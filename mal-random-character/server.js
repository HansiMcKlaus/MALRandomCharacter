import express from 'express'
import gis from 'async-g-i-s'

const app = express()
const PORT = 3001

app.get('/api/images', async (req, res) => {
  const q = req.query.q
  console.log(`Retrieving images for: ${q}`)
  if (!q) {
    return res.status(400).json({ error: 'Query parameter "q" is required' })
  }
  try {
    const images = await gis(q)
    res.json(images)
  } catch (error) {
    console.error('Error fetching images:', error)
    res.status(500).json({ error: 'Failed to fetch images' })
  }
})

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`)
})
