import express from 'express';
import cors from 'cors'; 
import pokemon from './schema/pokemon.js';
import './connect.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();

app.use(cors()); 
app.use(express.json()); 
app.use('/assets', express.static(path.join(__dirname, 'assets')));

app.get('/', (req, res) => {
  res.send('/pokemons pour voir la liste.');
});

// --- MODIFICATION POUR FILTRE STRICT (AND) ---
app.get('/pokemons', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;
    
    let typeParam = req.query.type; 
    let query = {};

    // Si on a reçu des types...
    if (typeParam) {
      // Conversion en tableau si ce n'est pas déjà fait
      const typesArray = Array.isArray(typeParam) ? typeParam : [typeParam];

      // On s'assure qu'on ne traite pas le cas "Tous"
      if (!typesArray.includes('Tous')) {
        
        // --- C'EST ICI QUE ÇA CHANGE ---
        // Avant : query.type = { $in: typesArray }; // (OR)
        // Après :
        query.type = { $all: typesArray }; // (AND) : Doit avoir TOUS les types demandés
      }
    }

    const data = await pokemon.find(query).skip(skip).limit(limit);
    const total = await pokemon.countDocuments(query);

    res.json({
      pokemons: data,
      total,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});
/////////////////////

//GET ONE BY ID
app.get('/pokemons/:id', async (req, res) => {
  try {
    const poke = await pokemon.findOne({ id: parseInt(req.params.id) });
    if (poke) res.json(poke);
    else res.status(404).json({ error: 'Pokemon not found' });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

//SEARCH BY NAME
app.get('/search', async (req, res) => {
  try {
    const name = req.query.name;
    // Recherche insensible à la casse ("pikachu" trouve "Pikachu")
    const poke = await pokemon.findOne({ "name.french": { $regex: new RegExp(name, "i") } });
    if (poke) res.json(poke);
    else res.status(404).json({ error: 'Pokemon not found' });
  } catch (error) {
    res.status(500).json({ error: 'Error during search' });
  }
});

//POST (CREATE)
app.post('/pokemons', async (req, res) => {
  try {
    const newPoke = new pokemon(req.body);
    await newPoke.save();
    res.status(201).json(newPoke);
  } catch (error) {
    res.status(400).json({ error: 'Could not create pokemon' });
  }
});

//UPDATE
app.put('/pokemons/:id', async (req, res) => {
  try {
    const updated = await pokemon.findOneAndUpdate(
      { id: parseInt(req.params.id) },
      req.body,
      { new: true }
    );
    res.json(updated);
  } catch (error) {
    res.status(400).json({ error: 'Update failed' });
  }
});

//DELETE
app.delete('/pokemons/:id', async (req, res) => {
  try {
    await pokemon.findOneAndDelete({ id: parseInt(req.params.id) });
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Delete failed' });
  }
});

app.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
});