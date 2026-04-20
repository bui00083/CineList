// API key from OMDb
const API_KEY = "4f215f44";

// Main app container
const app = document.getElementById("app");

// Nav items
const navItems = document.querySelectorAll(".nav-item");

// Store the currently searched movie
let currentMovieData = null;

// SPA page templates
const pages = {
  discover: `
    <section class="page-intro">
      <h1>Discover Movies</h1>
      <p>Search for films by title and add them to your personal wishlist.</p>
    </section>

    <section class="search-section">
      <form class="search-form" id="search-form">
        <input
          type="text"
          id="search-input"
          placeholder="Search movies by title..."
          aria-label="Search movies"
        />
        <button type="submit"><i class="fa-solid fa-magnifying-glass"></i></button>
      </form>
    </section>

    <section class="results-section"></section>
  `,

  wishlist: `
    <section class="page-intro">
      <h1>My Wishlist</h1>
      <p>Track the cinema you love and the stories you’re waiting for.</p>
    </section>

    <section class="movie-list" id="wishlist-list"></section>
  `,

  watched: `
    <section class="page-intro">
      <h1>Watched Movies</h1>
      <p>Keep track of the movies you’ve already seen.</p>
    </section>

    <section class="movie-list" id="watched-list">
      <p class="empty-message">Watched page coming next.</p>
    </section>
  `
};

// Load a page into the app
function loadPage(page) {
  app.className = page;
  app.innerHTML = pages[page];
  updateNav(page);

  //Go to Discover -> assign search event 
  if (page === "discover") {
    discoverSearchBar();
  }

  //Go to Wishlist -> Render the list taken from localStorage
  if (page === "wishlist") {
    renderWishlist();
  }

  //Go to Watched -> render the watched movie
  if (page === "watched") {
    renderWatched();
  }
}

// Handle nav click -> Move nav to the clicked item, render page data and load page
function redirectPage() {
  navItems.forEach(item => {
    item.addEventListener("click", function (event) {

      //prevent reload page and lost data
      event.preventDefault();

      //Take the name of the page from the nav item to assign to const page => load that page
      const page = this.dataset.page;
      loadPage(page);
    });
  });
}

// Update active nav item (highlight the nav - UX/UI design)
function updateNav(currentPage) {
  navItems.forEach(item => {
    //remove active (css) for all item to reset to unactive first
    item.classList.remove("active");

    //if the name of the page (in nav) match with the current page -> set active
    if (item.dataset.page === currentPage) {
      item.classList.add("active");
    }
  });
}

/**
 * FETCH API 
 */

// Fetch one movie from OMDb (website that I sign up email for the api key)
async function fetchMovie(searchText) {
  try {
    //Send request (async function so have to add await)
    const response = await fetch(
      `https://www.omdbapi.com/?apikey=${API_KEY}&t=${encodeURIComponent(searchText)}`
    );

    //Convert the JSON to object called data
    const data = await response.json();

    //Check error, it response is not valid -> throw an error
    if (!response.ok || data.Response === "False") {
      throw new Error(data.Error || "Failed to fetch movie");
    }

    //If response valid -> return object data
    return data;

    //
  } catch (error) {
    console.error("Error fetching movie:", error);
    return null;
  }
}

// Search form logic for Discover page for user to search movie
function discoverSearchBar() {
  const searchForm = document.getElementById("search-form");
  const searchInput = document.getElementById("search-input");

  if (!searchForm || !searchInput) return;

  //When user search by submit the form -> execute the function
  searchForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    //trim any extra space of the input value
    const searchText = searchInput.value.trim();

    //nothing type or just space -> return null
    if (searchText === "") return;

    //retrieve the data object by fetch function using the input text 
    const data = await fetchMovie(searchText);

    //If there is no data oject get return -> Movie not found notification
    if (!data) {
      const card = document.querySelector(".results-section");
      card.innerHTML = `
        <h2 class="section-title">Results</h2>
        <p class="empty-message">Movie not found.</p>
      `;
      return;
    }

    //If there is object that is returned -> assign it to current data
    currentMovieData = data;

    //Movie card section (to show the searching movie)
    const card = document.querySelector(".results-section");
    //Return the image of the movie
    const poster =

      data.Poster !== "N/A"
      //If there is Poster (true) -> return image of the data object
        ? data.Poster

        //If there is N/A (false) => return no image placeholder
        : "https://via.placeholder.com/90x120?text=No+Image";

    //Render the html into the card section 
    card.innerHTML = `
      <h2 class="section-title">Results</h2>
      <div class="movie-list">
        <article class="movie-card open-movie" data-id="${data.imdbID}">
          <div class="movie-poster">
            <img src="${poster}" alt="${data.Title}" />
          </div>

          <div class="movie-info">
            <div class="movie-top">
              <div>
                <h2>${data.Title}</h2>
                <p>${data.Year} • ${data.Director}</p>
              </div>
            </div>

            <p class="movie-plot">${data.Plot}</p>

            <div class="movie-actions">
              <button class="status-btn want add-btn" data-id="${data.imdbID}">
                <i class="fa-solid fa-plus"></i> Add to Wishlist
              </button>
            </div>
          </div>
        </article>
      </div>
    `;
  });
}

/**
 * GET WISHLIST (Local Storage)
 */

// Function GET: Get data (wish list) from localStorage
function getWishList() {
  const data = localStorage.getItem("wishList");
  //If there is an item call "wishlist" -> return it in object data
  //If not, create a new [] list of objects for the wishlist[].
  return data ? JSON.parse(data) : [];
}

// Function SAVE: Save wishlist to localStorage
function saveWishList(list) {
  //Save the updated list using setItem to the localStorage after add new movie
  localStorage.setItem("wishList", JSON.stringify(list));
}

//Function ADD: Add movie to wishlist
function addToWishList(movie) {
  //Get the list first (from local storage) -> continue to add the movie into the exist/non-exist list
  const wishList = getWishList();

  //Check: If the movie already exist, assign it to exists -> then alert
  const exists = wishList.some(item => item.imdbID === movie.imdbID);

  if (exists) {
    alert("Movie already added!");
    return false;
  }

  //Spread operator: Create a new object based on the copy of obj movie -> add {...status: "wishlist"} property.
  const movieToSave = {
    ...movie,
    status: "wishlist"
  };

  //Then push the new object (that alr has the status: wishlist) to wishlist[].
  wishList.push(movieToSave);

  //Save the wishlist using function SAVE
  saveWishList(wishList);
  return true;
}

// Render wishlist page
function renderWishlist() {
  //get the list from local Storage
  const list = getWishList();
  const container = document.getElementById("wishlist-list");

  //
  if (!container) return;

  container.innerHTML = "";

  //if the list is empty -> Show "no movies saved"
  if (list.length === 0) {
    container.innerHTML = `<p class="empty-message">No movies saved yet.</p>`;
    return;
  }

  //Loop through each movie -> create cards 
  list.forEach(movie => {
    const poster =
      movie.Poster !== "N/A"
        ? movie.Poster
        : "https://via.placeholder.com/90x120?text=No+Image";

    container.innerHTML += `
      <article class="movie-card open-movie" data-id="${movie.imdbID}">
        <div class="movie-poster">
          <img src="${poster}" alt="${movie.Title}" />
        </div>

        <div class="movie-info">
          <div class="movie-top">
            <div>
              <h2>${movie.Title}</h2>
              <p>${movie.Year}</p>
            </div>

            <button class="delete-btn" data-id="${movie.imdbID}" aria-label="Remove movie">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>

          <p class="movie-plot">${movie.Plot}</p>
        </div>
      </article>
    `;
  });
}

// Add-to-wishlist click
document.addEventListener("click", function (event) {
  const button = event.target.closest(".add-btn");
  //If there is no button/no movie searched -> return null.
  if (!button) return;
  if (!currentMovieData) return;

  //If there is movie (button) to click add -> assign the data of the current movie to "added"
  const added = addToWishList(currentMovieData);

  //If there is data added -> modify class name of the button to added, and change the UX/UI 
  if (added) {
    button.classList.add("added");
    button.innerHTML = `<i class="fa-solid fa-check"></i> Added`;
  }
});

// Delete from wishlist click
document.addEventListener("click", function (event) {
  const deleteBtn = event.target.closest(".delete-btn");
  //If there is no delete button to click -> return null
  if (!deleteBtn) return;

  //If there is a movie (delete button) to delete -> assign the id of the movie to "id"
  const id = deleteBtn.dataset.id;

  //get the wishlist from localStorage to filter out any movie that is not match with that ID 
  let wishList = getWishList();
  wishList = wishList.filter(movie => movie.imdbID !== id);

  //Then save the new list that doesn't have the movie user deleted.
  saveWishList(wishList);

  //Render the new wishlist back 
  if (app.className === "wishlist") {
    renderWishlist();
  }
});

document.addEventListener("click", function (event) {
  const closeBtn = event.target.closest(".close-modal");
  if (!closeBtn) return;

  closeMovieModal();
});

document.addEventListener("click", function (event) {
  const movieCard = event.target.closest(".open-movie");
  if (!movieCard) return;

  if (event.target.closest(".delete-btn")) return;
  if (event.target.closest(".add-btn")) return;

  // Nếu đang ở Discover, mở popup bằng currentMovieData
  if (app.className === "discover") {
    if (!currentMovieData) return;
    openMovieModal(currentMovieData);
    return;
  }

  // Nếu đang ở Wishlist / Watched, lấy movie từ localStorage
  const movieID = movieCard.dataset.id;
  const list = getWishList();
  const movie = list.find(item => item.imdbID === movieID);

  if (!movie) return;

  openMovieModal(movie);
});
function renderWatched() {
  const list = getWishList().filter(movie => movie.status === "watched");
  const container = document.getElementById("watched-list");

  if (!container) return;

  container.innerHTML = "";

  if (list.length === 0) {
    container.innerHTML = `<p class="empty-message">No watched movies yet.</p>`;
    return;
  }

  list.forEach(movie => {
    const poster =
      movie.Poster !== "N/A"
        ? movie.Poster
        : "https://via.placeholder.com/90x120?text=No+Image";

    container.innerHTML += `
      <article class="movie-card">
        <div class="movie-poster">
          <img src="${poster}" alt="${movie.Title}" />
        </div>  

        <div class="movie-info">
          <div class="movie-top">
            <div>
              <h2>${movie.Title}</h2>
              <p>${movie.Year}</p>
            </div>
          </div>

          <p class="movie-plot">${movie.Plot}</p>
        </div>
      </article>
    `;
  });
}

function openMovieModal(movie) {
  const modal = document.getElementById("movie-modal");
  const modalContent = document.getElementById("movie-modal-content");

  const poster =
    movie.Poster !== "N/A"
      ? movie.Poster
      : "https://via.placeholder.com/300x450?text=No+Image";

  modalContent.innerHTML = `
    <button class="close-modal" aria-label="Close popup">
      <i class="fa-solid fa-xmark"></i>
    </button>

    <div class="movie-modal-body">
      <div class="movie-modal-poster">
        <img src="${poster}" alt="${movie.Title}" />
      </div>

      <div class="movie-modal-info">
        <p class="movie-modal-tag">Now Watching</p>
        <h2>${movie.Title}</h2>
        <p><strong>Year:</strong> ${movie.Year}</p>
        <p><strong>Director:</strong> ${movie.Director || "N/A"}</p>
        <p><strong>Genre:</strong> ${movie.Genre || "N/A"}</p>
        <p><strong>IMDb:</strong> ${movie.imdbRating || "N/A"}</p>
        <p class="movie-plot">${movie.Plot || "No plot available."}</p>

        <button class="mark-watched-btn" data-id="${movie.imdbID}">
          <i class="fa-solid fa-circle-check"></i>
          Mark as Watched
        </button>
      </div>
    </div>
  `;

  modal.classList.remove("hidden");
  document.body.classList.add("modal-open");
}

function closeMovieModal() {
  const modal = document.getElementById("movie-modal");
  modal.classList.add("hidden");
  document.body.classList.remove("modal-open");
}
function markAsWatched(movieID) {
  const list = getWishList();

  const updatedList = list.map(movie => {
    if (movie.imdbID === movieID) {
      return {
        ...movie,
        status: "watched"
      };
    }
    return movie;
  });

  saveWishList(updatedList);
}

document.addEventListener("click", function (event) {
  const watchedBtn = event.target.closest(".mark-watched-btn");

  if (!watchedBtn) return;

  const movieID = watchedBtn.dataset.id;

  markAsWatched(movieID);
  closeMovieModal();

  if (app.className === "wishlist") {
    renderWishlist();
  }

  if (app.className === "watched") {
    renderWatched();
  }

  loadPage("watched");
});

document.addEventListener("click", function (event) {
  const modal = document.getElementById("movie-modal");

  if (event.target === modal) {
    closeMovieModal();
  }
});

// Start app
redirectPage();
loadPage("discover");

