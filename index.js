/*GLOBAL TREND ASSIGNMENT
 * API Integration Script
 * * Target API: JSONPlaceholder
 * Endpoints: /users, /posts
 */
const readline = require('readline');

// CONFIGURATION
const BASE_URL = 'https://jsonplaceholder.typicode.com';
const CACHE_DURATION_MS = 60 * 1000; // 1 Minute Cache

// IN-MEMORY CACHE
// Structure: { key: { data: <payload>, timestamp: <time> } }
const cache = new Map();

// UTILITY: HTTP FETCHER WITH CACHING
async function fetchData(endpoint) {
    const now = Date.now();
    
    // 1. Check Cache
    if (cache.has(endpoint)) {
        const cachedEntry = cache.get(endpoint);
        if (now - cachedEntry.timestamp < CACHE_DURATION_MS) {
            console.log(`[LOG] Returning cached data for ${endpoint}`);
            return cachedEntry.data;
        }
    }

    // 2. Fetch from Network
    console.log(`[LOG] Fetching fresh data from ${endpoint}...`);
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`);

        // Handle HTTP Errors (e.g., 404, 500)
        if (!response.ok) {
            throw new Error(`HTTP Error! Status: ${response.status}`);
        }

        const data = await response.json();

        // Validate Data (Basic check)
        if (!data || (Array.isArray(data) && data.length === 0)) {
            throw new Error('API returned empty or malformed data.');
        }

        // 3. Update Cache
        cache.set(endpoint, { data, timestamp: now });
        return data;

    } catch (error) {
        // Handle Network Errors / Timeouts
        console.error(`\n[ERROR] Failed to fetch ${endpoint}: ${error.message}`);
        return null; // Return null so the app doesn't crash
    }
}

// CORE FUNCTIONS

// Requirement: List items (Users)
async function listUsers() {
    const users = await fetchData('/users');
    if (!users) return;

    console.log('\n--- LIST OF USERS ---');
    console.table(users.map(u => ({ ID: u.id, Name: u.name, Email: u.email })));
}

// Requirement: List items with filtering (Posts by User ID)
async function listPostsByUser(userId) {
    if (!userId) {
        console.log('[WARN] Please provide a valid User ID.');
        return;
    }

    // Fetching ALL posts and filtering in memory (demonstrates logic)
    // Alternatively, we could use /posts?userId=X, but fetching all allows us to cache the whole list once.
    const posts = await fetchData('/posts');
    if (!posts) return;

    const filteredPosts = posts.filter(p => p.userId == userId);

    if (filteredPosts.length === 0) {
        console.log(`[INFO] No posts found for User ID ${userId}.`);
    } else {
        console.log(`\n--- POSTS BY USER ${userId} ---`);
        // Displaying a clean summary
        filteredPosts.forEach(p => {
            console.log(`[ID: ${p.id}] ${p.title.substring(0, 50)}...`);
        });
    }
}

// Requirement: Show detailed view for a single item by ID
async function showPostDetails(postId) {
    if (!postId) {
        console.log('[WARN] Please provide a Post ID.');
        return;
    }

    // Direct endpoint fetch for a single item
    const post = await fetchData(`/posts/${postId}`);
    
    if (post) {
        console.log('\n--- POST DETAILS ---');
        console.log(`Title:  ${post.title}`);
        console.log(`Author: User #${post.userId}`);
        console.log(`Body:   \n${post.body}`);
        console.log('--------------------');
    }
}

// CLI INTERFACE (READLINE)
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function showMenu() {
    console.log('\n=== API MENU ===');
    console.log('1. List all Users');
    console.log('2. Show Posts for a User (Filter)');
    console.log('3. Show Post Details (Get by ID)');
    console.log('4. Exit');
    rl.question('\nSelect an option (1-4): ', handleInput);
}

function handleInput(option) {
    switch (option.trim()) {
        case '1':
            listUsers().then(showMenu);
            break;
        case '2':
            rl.question('Enter User ID to filter by: ', (id) => {
                listPostsByUser(id).then(showMenu);
            });
            break;
        case '3':
            rl.question('Enter Post ID to view: ', (id) => {
                showPostDetails(id).then(showMenu);
            });
            break;
        case '4':
            console.log('Hoping to hear from you soon! \n Yours sincerely \n Abhijit Harsh ');
            rl.close();
            process.exit(0);
            break;
        default:
            console.log('[WARN] Invalid option. Try again.');
            showMenu();
            break;
    }
}

// START APP
console.log('Welcome to the API Integration Internship Task');
showMenu();