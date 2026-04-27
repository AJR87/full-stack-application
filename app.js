import express, {urlencoded} from 'express'
import { loadEnvFile } from 'node:process';
loadEnvFile();

const app = express()
app.use(urlencoded({extended:false}))

app.set('view engine', 'ejs');

let inputName = "name"
let inputFood = "food"

app.get('/', (req, res) => {
    let name = "evan"
    let surname = "burger"
    res.render(`index`, {
        name,
        surname,
        inputName,
        inputFood

    })
})
app.post('/john', (req, res) => {
    const {food, name} = req.body
    console.log(food, name)
    inputName = food
    inputFood = name
    res.redirect('/')
})

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

