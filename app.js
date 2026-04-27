import express from 'express'
import { loadEnvFile } from 'node:process';
loadEnvFile();

const app = express()

app.set('view engine', 'ejs');

app.get('/', (req, res) => {
    let name = "evan"
    let surname = "burger"
    res.render(`index`, {
        name,
        surname
    })
})

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

