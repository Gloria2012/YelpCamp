if(process.env.NODE_ENV !== "production"){
    require('dotenv').config();
}

const express = require('express');
//const cors = require('cors');
const path = require('path');
const mongoose= require('mongoose');
const ejsMate = require('ejs-mate');
const session = require('express-session');
const MongoStore = require('connect-mongo');

const flash = require('connect-flash');
const Joi = require('joi');
const ExpressError = require('./utils/ExpressError');
const passport = require('passport');
const LocalStrategy = require('passport-local');
const User = require('./models/user');
const methodOveride = require('method-override');
const userRoutes = require('./routes/users')
const campgroundRoutes = require('./routes/campground');
const reviewRoutes = require('./routes/reviews');
const mongoSanitize = require('express-mongo-sanitize');
const helmet = require('helmet');
//const dbUrl = process.env.DB_URL
const dbUrl = 'mongodb://127.0.0.1:27017/yelp-camp';

//const MongoDBStore = require("connect-mongo")(session);

//'mongodb://127.0.0.1:27017/yelp-camp'

//mongoose.connect(dbUrl, {
mongoose.connect(dbUrl, {
    useNewurlParser: true,
});

const db = mongoose.connection;
db.on("error", console.error.bind(console, 'connectioin error:'));
db.once('open', () =>{
    console.log('Datbase Connected');
})

const app = express();
//app.use(cors());
app.engine('ejs', ejsMate)

app.set('view engine', 'ejs')
app.set('views', path.join(__dirname, 'views'))

app.use(express.urlencoded({extended : true}))
app.use(methodOveride('_method'))
app.use(express.static(path.join(__dirname, 'public')))
app.use(mongoSanitize());
const store = MongoStore.create({
    mongoUrl: dbUrl,
    touchAfter: 24 * 60 * 60,
    crypto: {
        secret: 'thisshouldbeabettersecret!'
    }
});

store.on("error", function(e){
    console.log("SESSION STORE ERROR", e)
})

const sessionCongif= {
    store,
    name: 'session',
    secret: 'thisshouldbeabettersecret',
    resave: false,
    saveUninitialized: true,
    cookie: {
        httpOnly: true,
        //secure: true,
        expires: Date.now() + 1000 * 60 *60 *24 *7,
        maxAge: 1000 * 60 *60 *24 *7
    }

}
app.use(session(sessionCongif))
app.use(flash());
app.use(helmet({contentSecurityPolicy: false}));

const scriptSrcUrls = [
    "https://stackpath.boostrapcdn.com",
    "https://api.tiles.mapbox.com",
    "https://api.mapbox.com",
    "https://kit.fontawesome.com",
    "https://cdnjs.cloudflare.com",
    "https://cdn.jsdelivr.net"
];

const styleSrcUrls =[
    "https://kit-free.fontawesome.com",
    "https://stackpath.boostrapcdn.com",
    "https://api.mapbox.com",
    "https://api.tiles.mapbox.com",
    "https://fonts.googleapis.com",
    "https://use.fontawesome.com",
    "https://cdn.jsdelivr.net"
];

const connectSrcUrls = [
    "https://api.mapbox.com",
    "https://a.tiles.mapbox.com",
    "https://b.tiles.mapbox.com",
    "https://events.mapbox.com",
];

const fontSrcUrls = [];
app.use(
    helmet.contentSecurityPolicy({
        directives: {
            defaultSrc: [],
            connectSrc: ["'self'", ...connectSrcUrls],
            scriptSrc: ["'unsafe-inline'", "'self'", ...scriptSrcUrls],
            styleSrc: ["'self'", "'unsafe-inline'", ...styleSrcUrls],
            workerSrc :["'self'", "blob:"],
            objectSrc: [],
            imgSrc: [
                "'self'",
                "https: data: blob:"
               // "blob:",
               // "data:",
               // "https://res.cloudinary.com/dxuhsqwy4",
               // "https://images.unsplash.com",
            ],
            fontSrc:["'self'", ...fontSrcUrls]

        },

    })
);

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use((req, res, next) => {
   //console.log(req.originalUrl);
  // req.session.returnTo = '';
   //req.session.returnTo = '/campgrounds';
    if(!['/login', '/'].includes(req.originalUrl)){
        req.session.returnTo = req.originalUrl;
    }
    
    
   
   /* if(!['/login', '/'].includes(req.originalUrl)){
        req.session.returnTo = '';
    }
    else{
        req.session.returnTo = req.originalUrl;
    }*/

    res.locals.currentUser = req.user;
    res.locals.success = req.flash('success');
    res.locals.error = req.flash('error');
    next();
})

app.use('/fakeUser', async(req, res) => {
    const user = new User({email: 'sweoo.swe@gmail.com', username:'Gloria'})
    const newUser = await User.register(user, 'chicken');
    res.send(newUser);
})

app.use('/', userRoutes);
app.use('/campgrounds', campgroundRoutes);
app.use('/campgrounds/:id/reviews', reviewRoutes);


app.get('/', (req, res) =>{
    res.render('home')
});

app.all('*', (req, res, next) => {
    next(new ExpressError('Page Not Found', 404));
    //res.send('Oh Boy, Soemthing went wrong!')
})

app.use((err, req, res, next)=>{
    const {statusCode = 500} = err;
    if(!err.message) err.message = 'Oh No, Something Went Wrong!'
    res.status(statusCode).render('error', {err});
    //const {statusCode = 500,  message = 'Something went wrong' } = err;
    //res.status(statusCode).render('error');
    //res.send('Oh Boy, S00oemthing went wrong!')
})

app.listen(3000, () =>{
    console.log('Serving on port 3000')
})