<template>
  <h1 class="text-center mt-3 mb-4">MAL Random Character</h1>
  <div class="d-flex justify-content-center mb-3">
    <button :disabled="buttonsDisabled" class="btn btn-primary mx-3" @click="getRandomCharacter">Get Random Character</button>
    <button :disabled="buttonsDisabled" class="btn btn-primary mx-3" @click="getRandomPopularCharacter">Get Popular Character</button>
    <button :disabled="buttonsDisabled || !user" class="btn btn-primary mx-3" @click="getRandomCharacterFromList">Get Character from List</button>
    <b-form @submit.prevent="getRandomCharacterFromList">
      <b-form-input
        v-model="user"
        placeholder="MAL User"
        style="width: 200px;" />
    </b-form>
  </div>
  <div v-if="isLoading" class="mt-5 d-flex justify-content-center">
    <h3>Loading...</h3>
  </div>
  <div v-if="character" class="mb-3 mx-5 d-flex justify-content-center">
    <b-card class="text-center" style="width: fit-content; max-width: 260px; height: fit-content; margin-right: 1em;">
      <a :href="character.url" target="_blank" style="color: inherit; text-decoration: none;">
        <b-card-title>
          {{ character.name }}
        </b-card-title>
      </a>
      <p>
        <a :href="character.anime[0]?.anime.url || character.manga[0]?.manga.url" target="_blank" style="color: inherit; text-decoration: none;">
        {{ character.anime[0]?.anime.title || character.manga[0]?.manga.title }}
        </a>
      </p>
      <a :href="character.url" target="_blank" style="color: inherit; text-decoration: none;">
        <img :src="character.images.jpg.image_url" class="" style="max-width: 100%;" alt="Character Image">
      </a>
    </b-card>
    <b-card class="w-100 overflow-auto" style="max-width: 1400px; max-height: 750px;">
      <div class="d-flex justify-content-left" v-if="!characterImages">
        <button v-if="!isImagesLoading" class="btn btn-primary" @click="getCharacterImages">Get Character Images</button>
        <p v-if="isImagesLoading">Loading Images...</p>
      </div>
      <div v-if="characterImages" class="d-flex flex-wrap gap-3">
        <div
          v-for="(img, index) in characterImages"
          :key="index"
          @click="openImageinGallery(index)"
          style="width: 150px; height: 200px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
          <img
            :src="img.url"
            alt="Image not available"
            style="max-width: 100%; max-height: 100%; object-fit: contain;" />
        </div>
      </div>
    </b-card>
  </div>
  <b-modal
    v-model="isImageGalleryVisible"
    hide-header
    hide-footer
    centered
    size="xl" >
    <div style="width: 100%; height: 675px; position: relative; display: flex; align-items: center; justify-content: center; margin: 0 auto;">
      <b-button
        variant="dark"
        @click.stop="prevImage"
        style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); z-index: 2; opacity: 0.7;" >
        &lt;
      </b-button>
      <img
        v-if="currentImage"
        :src="currentImage.url"
        alt="Image"
        style="width: 100%; height: 100%; object-fit: contain; display: block;" />
      <b-button
        variant="dark"
        @click.stop="nextImage"
        style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); z-index: 2; opacity: 0.7;" >
        &gt;
      </b-button>
    </div>
  </b-modal>
</template>

<script>
export default {
  data() {
    return {
      buttonsDisabled: false,
      isLoading: false,
      isImagesLoading: false,
      user: 'HansiMcKlaus',
      animelistUser: null,
      animelist: null,
      character: null,
      characterImages: null,
      imageLimit: 48,
      currentImage: null,
      currentImageIndex: null,
      isImageGalleryVisible: false,
    }
  },
  mounted() {
    window.addEventListener('keydown', this.handleKeydown)
  },
  methods: {
    beforeCharacterSearch () {
      this.isLoading = true
      this.character = null
      this.characterImages = null
      this.disableButtons()
    },
    async disableButtons () {
      this.buttonsDisabled = true
      await new Promise(resolve => setTimeout(resolve, 1000))
      this.buttonsDisabled = false
    },
    async getFullCharacter (id) {
      try {
        const response = await fetch(`https://api.jikan.moe/v4/characters/${id}/full`)
        const data = await response.json()
        if (data && data.data) {
          return data.data
        } else {
          console.error("Failed to fetch character data")
          return null
        }
      } catch (error) {
        console.error("Failed to fetch character", error)
        return null
      }
    },
    async getAnimelist () {
      try {
        if (this.animelist && this.animelistUser === this.user) {
          return this.animelist
        }
        try {
          const xmlResponse = await fetch(`/animelists/${this.user}.xml`)
          const xmlText = await xmlResponse.text()

          if (!xmlText.trim().startsWith('<?xml')) {
            throw new Error("No XML file found — falling back")
          }

          const parser = new DOMParser()
          const xmlDoc = parser.parseFromString(xmlText, "text/xml")

          const animeNodes = xmlDoc.getElementsByTagName("anime")

          const animeList = Array.from(animeNodes)
            .filter(anime => anime.getElementsByTagName("my_status")[0].textContent === "Completed")
            .map(anime => ({
              anime_id: parseInt(anime.getElementsByTagName("series_animedb_id")[0].textContent),
              title: anime.getElementsByTagName("series_title")[0].textContent
            }))

          this.animelistUser = this.user
          this.animelist = animeList
          return animeList

        } catch (err) {
          console.warn(`No valid local XML for ${this.user}, falling back to API`)
        }

        try {
          const animelistResponse = await fetch(`/mal-list/${this.user}/load.json?status=2`)
          if (!animelistResponse.ok) {
            throw new Error(`MAL API returned ${animelistResponse.status} for user ${this.user}`)
          }
          const animelist = await animelistResponse.json()

          if (animelist) {
            this.animelistUser = this.user
            this.animelist = animelist
            return animelist
          } else {
            console.error("Failed to fetch animelist data from API")
            return null
          }
        } catch (error) {
          console.error("Failed to fetch animelist from API fallback:", error)
          return null
        }
      } catch (error) {
        console.error("Failed to fetch animelist data", error)
        return null
      }
    },
    cleanUpImageUrls(images) {
      return images.map(image => {
        const match = image.url.match(/^(.*?\.(png|jpg|jpeg|gif|bmp|webp))/i)
        const cleanUrl = match ? match[1] : image.url
        return {
          ...image,
          url: cleanUrl
        }
      })
    },
    async getRandomCharacter () {
      this.beforeCharacterSearch()
      const randomId = Math.floor(Math.random() * 276300)
      const character = await this.getFullCharacter(randomId)
      if (character) {
        this.character = character
      } else {
        this.character = null
      }
      this.isLoading = false
    },
    async getRandomPopularCharacter () {
      this.beforeCharacterSearch()
      const maxPopularRank = 500
      const randomRank = Math.floor(Math.random() * maxPopularRank) + 1
      try {
        const popularCharacterResponse = await fetch(`https://api.jikan.moe/v4/characters?order_by=favorites&sort=desc&limit=1&page=${randomRank}`)
        const popularCharacter = await popularCharacterResponse.json()
        const popularCharacterFull = await this.getFullCharacter(popularCharacter.data[0].mal_id)
        if (popularCharacterFull) {
          this.character = popularCharacterFull
        } else {
          this.character = null
        }
        this.isLoading = false
      } catch (error) {
        console.error("Failed to fetch character", error)
        this.character = null
      }
    },
    async getRandomCharacterFromList () {
      this.beforeCharacterSearch()
      if (!this.user) {
        return
      }
      try {
        const animelist = await this.getAnimelist()
        if (animelist === null) {
          return
        }
        const randomAnimeIndex = Math.floor(Math.random() * animelist.length)

        const charactersResponse = await fetch(`https://api.jikan.moe/v4/anime/${animelist[randomAnimeIndex].anime_id}/characters`)
        const charactersData = await charactersResponse.json()
        let characters = charactersData.data

        if (!characters || characters.length === 0) {
          this.character = null
          return
        }

        characters.sort((a, b) => b.favorites - a.favorites)
        const topCharacters = characters.slice(0, 5)
        const randomTopCharacter = topCharacters[Math.floor(Math.random() * topCharacters.length)]

        const character = await this.getFullCharacter(randomTopCharacter.character.mal_id)

        if (character) {
          this.character = character
        } else {
          this.character = null
        }
        this.isLoading = false
      } catch (error) {
        console.error("Failed to fetch character", error)
        this.character = null
      }
    },
    async getCharacterImages () {
      this.isImagesLoading = true
      try {
        const title = this.character.anime?.[0]?.anime?.title || this.character.anime?.[0]?.manga?.title || ''
        const name = this.character.name
        const query = name.includes(' ') ? `${name}`.trim() : `${name} ${title}`.trim()
        const res = await fetch(`/api/images?q=${encodeURIComponent(query + ' anime')}`)
        if (!res.ok) throw new Error('Image API failed')
        const results = await res.json()
        this.characterImages = this.cleanUpImageUrls(results.slice(0, this.imageLimit))
      } catch (error) {
        console.error("Failed to fetch character images", error)
        this.characterImages = null
      }
      this.isImagesLoading = false
    },
    openImageinGallery (index) {
      this.isImageGalleryVisible = true
      this.currentImage = this.characterImages[index]
      this.currentImageIndex = index
    },
    prevImage () {
      this.currentImageIndex = (this.currentImageIndex - 1 + this.characterImages.length) % this.characterImages.length
      this.currentImage = this.characterImages[this.currentImageIndex]
    },
    nextImage () {
      this.currentImageIndex = (this.currentImageIndex + 1 + this.characterImages.length) % this.characterImages.length
      this.currentImage = this.characterImages[this.currentImageIndex]
    },
    handleKeydown(event) {
      if (!this.isImageGalleryVisible) return
      if (event.key === 'ArrowLeft') {
        this.prevImage()
      } else if (event.key === 'ArrowRight') {
        this.nextImage()
      }
    },
  },
}
</script>