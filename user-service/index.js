const express = require('express');
const app = express();
const port = 3000;
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
app.use(bodyParser.json());
mongoose.connect('mongodb://mongo:27017/users')
.then(()=>{console.log('Connected to MongoDB')})
.catch((err)=>{console.error("MongoDB connection error:", err)});

const UserSchema = new mongoose.Schema({
    name: String,
    email: String
});

const User = mongoose.model('User', UserSchema);
app.get('/users',async (req,res)=>{
    const users = await User.find();
    res.json(users);
});
app.post('/users',async(req,res)=>{
    const {name, email} = req.body;
    try{
        const user = new User({name, email});
        await user.save();
        res.status(201).json(user);
    } catch (error) {
        console.error("Error saving: ",error);
        res.status(500).json({error: "Internal Server Error"})
    }
});
app.get('/',(req,res)=>{
    res.send('User service is running');
})

app.listen(port,()=>{
    console.log(`User service listening at http://localhost:${port}`)
});