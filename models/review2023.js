const mongoose = require('mongoose');
const Schema = mongoose.Schema;


const review2023Schema = new Schema({
    body :String,
    rating: Number,
    author: {
        type: Schema.Types.ObjectId,
        ref: 'User'
    }
});

module.exports = mongoose.model("Review2023", reviewSchema);