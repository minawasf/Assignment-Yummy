
                   // DOM ELEMENTS
const elements = {
    loadingScreen: document.getElementById('loadingScreen'),
    innerLoading: document.getElementById('innerLoading'),
    menuToggle: document.getElementById('menuToggle'),
    navTab: document.getElementById('navTab'),
    navItems: document.querySelectorAll('.nav-item'),
    searchContainer: document.getElementById('searchContainer'),
    searchByName: document.getElementById('searchByName'),
    searchByLetter: document.getElementById('searchByLetter'),
    rowData: document.getElementById('rowData'),
    mainWrapper: document.querySelector('.main-wrapper')
};

let currentSection = 'home';
let searchTimeout = null;
let mealModal = null;
let formValidation = {
    name: false,
    email: false,
    phone: false,
    age: false,
    password: false,
    repassword: false
};

 
 
 // API 
const API_BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

const API = {
    searchByName: (query) => `${API_BASE_URL}/search.php?s=${query}`,
    searchByLetter: (letter) => `${API_BASE_URL}/search.php?f=${letter}`,
    getMealById: (id) => `${API_BASE_URL}/lookup.php?i=${id}`,
    getCategories: () => `${API_BASE_URL}/categories.php`,
    getAreas: () => `${API_BASE_URL}/list.php?a=list`,
    getIngredients: () => `${API_BASE_URL}/list.php?i=list`,
    filterByCategory: (category) => `${API_BASE_URL}/filter.php?c=${category}`,
    filterByArea: (area) => `${API_BASE_URL}/filter.php?a=${area}`,
    filterByIngredient: (ingredient) => `${API_BASE_URL}/filter.php?i=${ingredient}`
};


// REGEX VALIDATION PATTERNS

const REGEX_PATTERNS = {
    name: new RegExp("^[a-zA-Z\\s]{3,}$"), // على الأقل 3 حروف، حروف ومسافات بس
    email: new RegExp("^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"), 
    phone: new RegExp("^[\\d\\s\\-\\+\\(\\)]{10,}$"), //  تبقيعلي الأقل 10 أرقام مع تنسيقات اختيارية
    age: new RegExp("^(1[89]|[2-9]\\d|1[01]\\d|120)$"), // العمر بين 18 و120علشان لو جدي طلب فالقبر 
    password: new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$")  // على الأقل 8 أحرف، حرف كبير، حرف صغير، رقم

};




// INITIALIZATION

document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
 // Initialize Bootstrap Modal
 const modalElement = document.getElementById('mealModal');
    if (modalElement) {
        mealModal = new bootstrap.Modal(modalElement);
    }
      // Hide loading screen after delay 
    setTimeout(() => {
     elements.loadingScreen.classList.add('fade-out');
        setTimeout(() => {
            elements.loadingScreen.style.display = 'none';
        }, 500);
        loadDefaultMeals();
    }, 1500);

    setupEventListeners();
}


// EVENT LISTENERS


function setupEventListeners() {
    elements.menuToggle.addEventListener('click', toggleMenu);

    // Navigation items with animation
    elements.navItems.forEach((item, index) => {
        // Add staggered animation when menu opens
        item.style.animationDelay = `${index * 0.1}s`;
        
        item.addEventListener('click', function() {
            const section = this.getAttribute('data-section');
            handleNavigate(section);
            
            // Close menu on mobile
            if (window.innerWidth < 768) {
                elements.navTab.classList.remove('active');
            }
        });
    });

    // Search inputs
    elements.searchByName.addEventListener('input', (e) => {
        handleSearchByName(e.target.value);
    });

    elements.searchByLetter.addEventListener('input', (e) => {
        const value = e.target.value.toUpperCase();
        e.target.value = value;
        handleSearchByLetter(value);
    });
}

function toggleMenu() {
    elements.navTab.classList.toggle('active');
}


// ++++++++++++++++++++ NAVIGATION HANDLERS


async function handleNavigate(section) {
    currentSection = section;
    
    // Clear data
    elements.rowData.innerHTML = '';
    
    // Clear search inputs
    elements.searchByName.value = '';
    elements.searchByLetter.value = '';
    
    // Toggle search container visibility
    elements.searchContainer.style.display = section === 'search' ? 'block' : 'none';

    showLoading();

    try {
        switch (section) {
            case 'search':
                await loadDefaultMeals();
                break;
            case 'categories':
                await loadCategories();
                break;
            case 'area':
                await loadAreas();
                break;
            case 'ingredients':
                await loadIngredients();
                break;
            case 'contact':
                displayContactForm();
                hideLoading();
                break;
            default:
                await loadDefaultMeals();
        }
    } catch (error) {
        console.error('Navigation error:', error);
        displayError('Failed to load content. Please try again.');
        hideLoading();
    }
}

// API FUNCTIONS


async function fetchData(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
}

async function loadDefaultMeals() {
    try {
        const data = await fetchData(API.searchByName(''));
        const meals = data.meals ? data.meals.slice(0, 20) : [];
        displayMeals(meals);
    } catch (error) {
        console.error('Error loading meals:', error);
        displayError('Failed to load meals');
    } finally {
        hideLoading();
    }
}

async function loadCategories() {
    try {
        const data = await fetchData(API.getCategories());
        displayCategories(data.categories || []);
    } catch (error) {
        console.error('Error loading categories:', error);
        displayError('Failed to load categories');
    } finally {
        hideLoading();
    }
}

async function loadAreas() {
    try {
        const data = await fetchData(API.getAreas());
        displayAreas(data.meals || []);
    } catch (error) {
        console.error('Error loading areas:', error);
        displayError('Failed to load areas');
    } finally {
        hideLoading();
    }
}

async function loadIngredients() {
    try {
        const data = await fetchData(API.getIngredients());
    const ingredients = data.meals ? data.meals.slice(0, 20) : [];
        displayIngredients(ingredients);
    } catch (error) {
        console.error('Error loading ingredients:', error);
           displayError('Failed to load ingredients');
    } finally {
        hideLoading();
    }
}

async function loadMealDetails(mealId) {
 try {
        showLoading();
        const data = await fetchData(API.getMealById(mealId));
        if (data.meals && data.meals.length > 0) {
            displayMealDetails(data.meals[0]);
        }
    } catch (error) {
        console.error('Error loading meal details:', error);
        showAlert('Failed to load meal details', 'error');
      } finally {
        hideLoading();
    }
}


//_____________ SEARCH HANDLERS


function handleSearchByName(query) {
    if (searchTimeout) clearTimeout(searchTimeout);
    
    searchTimeout = setTimeout(async () => {
        if (query.trim()) {
            showLoading();
         try {
                const data = await fetchData(API.searchByName(query));
                const meals = data.meals ? data.meals.slice(0, 20) : [];
                displayMeals(meals);
              } catch (error) {
                console.error('Search error:', error);
                displayError('No meals found');
     } finally {
                hideLoading();
            }
        } else {
            loadDefaultMeals();
        }
    }, 300);
}

async function handleSearchByLetter(letter) {
    if (letter) {
        showLoading();
        try {
            const data = await fetchData(API.searchByLetter(letter));
            const meals = data.meals ? data.meals.slice(0, 20) : [];
            displayMeals(meals);
        } catch (error) {
            console.error('Search error:', error);
            displayError('No meals found');
        } finally {
            hideLoading();
        }
    } else {
        loadDefaultMeals();
    }
}

async function handleCategoryClick(category) {
    showLoading();
    currentSection = 'search';
    elements.searchContainer.style.display = 'block';
    
    try {
        const data = await fetchData(API.filterByCategory(category));
        const meals = data.meals ? data.meals.slice(0, 20) : [];
        displayMeals(meals);
    } catch (error) {
        console.error('Category filter error:', error);
        displayError('Failed to load meals');
    } finally {
        hideLoading();
    }
}

async function handleAreaClick(area) {
    showLoading();
    currentSection = 'search';
    elements.searchContainer.style.display = 'block';
    
    try {
        const data = await fetchData(API.filterByArea(area));
        const meals = data.meals ? data.meals.slice(0, 20) : [];
        displayMeals(meals);
    } catch (error) {
        console.error('Area filter error:', error);
        displayError('Failed to load meals');
    } finally {
        hideLoading();
    }
}

async function handleIngredientClick(ingredient) {
    showLoading();
    currentSection = 'search';
    elements.searchContainer.style.display = 'block';
    
    try {
        const data = await fetchData(API.filterByIngredient(ingredient));
        const meals = data.meals ? data.meals.slice(0, 20) : [];
        displayMeals(meals);
    } catch (error) {
        console.error('Ingredient filter error:', error);
        displayError('Failed to load meals');
    } finally {
        hideLoading();
    }
}


//_________________  DISPLAY FUNCTIONS


function displayMeals(meals) {
    if (!meals || meals.length === 0) {
        displayEmpty('No meals found');
        return;
    }

    elements.rowData.innerHTML = meals.map(meal => `
        <div class="col-md-3 col-sm-6">
            <div class="meal-card" onclick="loadMealDetails('${meal.idMeal}')">
                <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
                <div class="meal-overlay">
                    <h3 class="meal-title">${meal.strMeal}</h3>
                </div>
            </div>
        </div>
    `).join('');
}

function displayCategories(categories) {
    if (!categories || categories.length === 0) {
        displayEmpty('No categories found');
        return;
    }

    elements.rowData.innerHTML = categories.map(cat => {
        const description = cat.strCategoryDescription 
            ? cat.strCategoryDescription.substring(0, 120) + '...' 
            : '';
        
        return `
        <div class="col-md-3 col-sm-6">
            <div class="category-card" onclick="handleCategoryClick('${cat.strCategory}')">
                <i class="fa-solid fa-utensils card-icon"></i>
                <h3 class="card-title">${cat.strCategory}</h3>
                <p class="card-description">${description}</p>
            </div>
        </div>
    `}).join('');
}

function displayAreas(areas) {
    if (!areas || areas.length === 0) {
        displayEmpty('No areas found');
        return;
    }

    const areaIcons = {
        'American': 'fa-flag-usa',
        'British': 'fa-crown',
        'Canadian': 'fa-leaf',
        'Chinese': 'fa-dragon',
        'Croatian': 'fa-earth-europe',
        'Dutch': 'fa-windmill',
        'Egyptian': 'fa-pyramid',
        'French': 'fa-wine-glass',
        'Greek': 'fa-building-columns',
        'Indian': 'fa-om',
        'Irish': 'fa-clover',
        'Italian': 'fa-pizza-slice',
        'Jamaican': 'fa-music',
        'Japanese': 'fa-torii-gate',
        'Kenyan': 'fa-globe-africa',
        'Malaysian': 'fa-globe-asia',
        'Mexican': 'fa-pepper-hot',
        'Moroccan': 'fa-mosque',
        'Polish': 'fa-earth-europe',
        'Portuguese': 'fa-fish',
        'Russian': 'fa-landmark',
        'Spanish': 'fa-guitar',
        'Thai': 'fa-bowl-rice',
        'Tunisian': 'fa-globe-africa',
        'Turkish': 'fa-moon',
        'Unknown': 'fa-question',
        'Vietnamese': 'fa-bowl-food'
    };

    elements.rowData.innerHTML = areas.map(area => {
        const icon = areaIcons[area.strArea] || 'fa-earth-americas';
        return `
        <div class="col-md-3 col-sm-6">
            <div class="area-card" onclick="handleAreaClick('${area.strArea}')">
                <i class="fa-solid ${icon} card-icon"></i>
                <h3 class="card-title">${area.strArea}</h3>
            </div>
        </div>
    `}).join('');
}

function displayIngredients(ingredients) {
    if (!ingredients || ingredients.length === 0) {
        displayEmpty('No ingredients found');
        return;
    }

 elements.rowData.innerHTML = ingredients.map(ing => {
        const description = ing.strDescription 
            ? ing.strDescription.substring(0, 100) + '...' 
            : '';
            
        return `
        <div class="col-md-3 col-sm-6">
            <div class="ingredient-card" onclick="handleIngredientClick('${ing.strIngredient}')">
                <i class="fa-solid fa-leaf card-icon"></i>
                <h3 class="card-title">${ing.strIngredient}</h3>
                ${description ? `<p class="card-description">${description}</p>` : ''}
            </div>
        </div>
    `}).join('');
}

function displayMealDetails(meal) {
    // Collect ingredients
const ingredients = [];
    for (let i = 1; i <= 20; i++) {
        if (meal[`strIngredient${i}`] && meal[`strIngredient${i}`].trim()) {
            ingredients.push({
                ingredient: meal[`strIngredient${i}`],
                measure: meal[`strMeasure${i}`] || ''
            });
        }
    }

    // Parse tags
    const tags = meal.strTags ? meal.strTags.split(',').map(tag => tag.trim()) : [];

 const detailsHTML = `
        <h2 class="meal-detail-title">${meal.strMeal}</h2>
        
        <img src="${meal.strMealThumb}" alt="${meal.strMeal}" class="meal-detail-image">
        
        <div class="info-badges">
            <div class="info-badge">
                <div class="badge-label">Category</div>
                <div class="badge-value">${meal.strCategory || 'N/A'}</div>
            </div>
            <div class="info-badge">
                <div class="badge-label">Area</div>
                <div class="badge-value">${meal.strArea || 'N/A'}</div>
            </div>
        </div>

  ${tags.length > 0 ? `
            <div class="meal-tags">
                ${tags.map(tag => `<span class="tag">#${tag}</span>`).join('')}
            </div>
        ` : ''}

        <div class="ingredients-section">
            <h3 class="section-title">Recipes (Ingredients)</h3>
            <div class="ingredients-grid">
                ${ingredients.map(item => `
                    <div class="ingredient-item">
                        ${item.measure} ${item.ingredient}
                    </div>
                `).join('')}
            </div>
        </div>

        <div class="instructions-section">
            <h3 class="section-title">Instructions</h3>
            <p class="instructions-text">${meal.strInstructions}</p>
        </div>

    ${meal.strYoutube || meal.strSource ? `
            <div class="meal-links">
                ${meal.strSource ? `
                    <a href="${meal.strSource}" target="_blank" rel="noopener noreferrer" class="meal-link">
                        <i class="fa-solid fa-link me-2"></i>Source
                    </a>
                ` : ''}
          ${meal.strYoutube ? `
                    <a href="${meal.strYoutube}" target="_blank" rel="noopener noreferrer" class="meal-link">
                        <i class="fa-brands fa-youtube me-2"></i>Youtube
                    </a>
                ` : ''}
            </div>
        ` : ''}
    `;

    document.getElementById('mealDetails').innerHTML = detailsHTML;
    mealModal.show();
}

function displayContactForm() {
    // Reset validation state
 formValidation = {
        name: false,
        email: false,
        phone: false,
        age: false,
        password: false,
        repassword: false
    };

    elements.rowData.innerHTML = `
        <div class="col-12">
            <div class="contact-form">
                <h2>Contact Us</h2>
                <form id="contactForm" onsubmit="handleContactSubmit(event)">
                    <div class="row g-3">
                        <div class="col-md-6">
                            <label for="contactName" class="form-label">Name</label>
                            <input 
                                type="text" 
                                class="form-control" 
                                id="contactName" 
                                placeholder="Enter your name"
                                oninput="validateField('name', this.value)"
                            >
                            <div class="invalid-feedback">Name must be at least 3 letters (letters only)</div>
                        </div>
                        
                        <div class="col-md-6">
                            <label for="contactEmail" class="form-label">Email</label>
                            <input 
                                type="email" 
                                class="form-control" 
                                id="contactEmail" 
                                placeholder="Enter your email"
                                oninput="validateField('email', this.value)"
                            >
                            <div class="invalid-feedback">Please enter a valid email address</div>
                        </div>
                        
                        <div class="col-md-6">
                            <label for="contactPhone" class="form-label">Phone</label>
                            <input 
                                type="tel" 
                                class="form-control" 
                                id="contactPhone" 
                                placeholder="Enter your phone number"
                                oninput="validateField('phone', this.value)"
                            >
                            <div class="invalid-feedback">Please enter a valid phone number (at least 10 digits)</div>
                        </div>
                        
                        <div class="col-md-6">
                            <label for="contactAge" class="form-label">Age</label>
                            <input 
                                type="number" 
                                class="form-control" 
                                id="contactAge" 
                                placeholder="Enter your age"
                                oninput="validateField('age', this.value)"
                            >
                            <div class="invalid-feedback">Age must be between 18 and 120</div>
                        </div>
                        
                        <div class="col-md-6">
                            <label for="contactPassword" class="form-label">Password</label>
                            <input 
                                type="password" 
                                class="form-control" 
                                id="contactPassword" 
                                placeholder="Enter password"
                                oninput="validateField('password', this.value)"
                            >
                            <div class="invalid-feedback">Password must be at least 8 characters with uppercase, lowercase, and number</div>
                        </div>
                        
                        <div class="col-md-6">
                            <label for="contactRePassword" class="form-label">Repassword</label>
                            <input 
                                type="password" 
                                class="form-control" 
                                id="contactRePassword" 
                                placeholder="Reenter password"
                                oninput="validateField('repassword', this.value)"
                            >
                            <div class="invalid-feedback">Passwords do not match</div>
                        </div>
                    </div>
                    
                    <button type="submit" id="submitBtn" class="btn submit-btn" disabled>Submit</button>
                </form>
            </div>
        </div>
    `;
}

// FORM VALIDATION


function validateField(fieldName, value) {
    const field = document.getElementById(`contact${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)}`) || 
                  document.getElementById('contactRePassword');
    let isValid = false;

    switch (fieldName) {
        case 'name':
            isValid = REGEX_PATTERNS.name.test(value);
            break;
      case 'email':
            isValid = REGEX_PATTERNS.email.test(value);
          break;
        case 'phone':
            isValid = REGEX_PATTERNS.phone.test(value);
            break;
          case 'age':
             isValid = REGEX_PATTERNS.age.test(value);
            break;
  case 'password':
            isValid = REGEX_PATTERNS.password.test(value);
            // Also revalidate repassword if password changes
            const repasswordField = document.getElementById('contactRePassword');
          if (repasswordField && repasswordField.value) {
                validateField('repassword', repasswordField.value);
            }
            break;
        case 'repassword':
            const passwordField = document.getElementById('contactPassword');
            isValid = value === passwordField.value && value.length > 0;
            break;
    }

    // Update field validation state
    formValidation[fieldName] = isValid;

    if (value.length > 0) {
        if (isValid) {
            field.classList.remove('is-invalid');
            field.classList.add('is-valid');
        } else {
            field.classList.remove('is-valid');
            field.classList.add('is-invalid');
        }
    } else {
        field.classList.remove('is-valid', 'is-invalid');
        formValidation[fieldName] = false;
    }

    updateSubmitButton();
}

function updateSubmitButton() {
    const submitBtn = document.getElementById('submitBtn');
    const allValid = Object.values(formValidation).every(val => val === true);
    
    if (submitBtn) {
        submitBtn.disabled = !allValid;
        
        if (allValid) {
            submitBtn.classList.remove('btn-secondary');
            submitBtn.classList.add('btn-success');
        } else {
            submitBtn.classList.remove('btn-success');
            submitBtn.classList.add('btn-secondary');
        }
    }
}

function handleContactSubmit(event) {
    event.preventDefault();
    
    // Double check all validations
    const allValid = Object.values(formValidation).every(val => val === true);
    
    if (!allValid) {
        showAlert('Please fill all fields correctly', 'danger');
        return;
    }
    
    // Show success message
    showAlert('Thank you for your message! We will get back to you soon.', 'success');
    
    event.target.reset();
    
    // Reset validation states
    const formFields = event.target.querySelectorAll('.form-control');
    formFields.forEach(field => {
        field.classList.remove('is-valid', 'is-invalid');
    });
    
    formValidation = {
        name: false,
        email: false,
        phone: false,
        age: false,
        password: false,
        repassword: false
    };
    
    updateSubmitButton();
    

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function displayError(message) {
    elements.rowData.innerHTML = `
        <div class="col-12">
            <div class="empty-state">
                <i class="fa-solid fa-exclamation-circle empty-icon text-danger"></i>
                <p class="empty-message">${message}</p>
            </div>
        </div>
    `;
}

function displayEmpty(message) {
    elements.rowData.innerHTML = `
        <div class="col-12">
            <div class="empty-state">
                <i class="fa-solid fa-info-circle empty-icon"></i>
                <p class="empty-message">${message}</p>
            </div>
        </div>
    `;
}


// +++LOADING HELPERS
function showLoading() {
    elements.innerLoading.classList.remove('d-none');
    elements.innerLoading.classList.add('d-flex', 'active');
}

function hideLoading() {
    elements.innerLoading.classList.remove('d-flex', 'active');
    elements.innerLoading.classList.add('d-none');
}
// ALERT


function showAlert(message, type = 'success') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} custom-alert`;
    alertDiv.innerHTML = `
        <i class="fa-solid fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'} me-2"></i>
        ${message}
    `;
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        alertDiv.style.animation = 'slideDown 0.3s ease reverse';
        setTimeout(() => alertDiv.remove(), 300);
    }, 3000);
}

// UTILITY FUNCTIONS


function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

console.log('%c🍔 Yummy Food App Initialized! ', 'background: #000; color: #fff; padding: 10px; font-size: 16px; font-weight: bold;');
console.log('%c📡 API: TheMealDB', 'color: #666; font-size: 12px;');
console.log('%c💻 Built with: HTML5 + Bootstrap 5 + Vanilla JavaScript', 'color: #666; font-size: 12px;');
console.log('%c✅ Features: Search, Categories, Areas, Ingredients, Contact Form with Regex Validation', 'color: #4CAF50; font-size: 12px;');