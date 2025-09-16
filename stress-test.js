/**
 * Stress test script for Web Racing Master
 * Sends 4 GraphQL mutations per second with position data
 * While simultaneously querying position and calculating processing delay
 */

// Configuration
const CHAIN_ID = '7c576d494855e2119e7063cb89f140fc46524cafec743a7a3954c6dcbea76899'; // Example chain ID
const APPLICATION_ID = '9733377eece1f606cab681b80c8bdf0234e3a3374b2db282074cc24caa22e211'; // Example application ID
const GRAPHQL_ENDPOINT = `http://localhost:8081/chains/${CHAIN_ID}/applications/${APPLICATION_ID}`;
const MUTATIONS_PER_SECOND = 5; // 4 mutations per second
const INTERVAL_MS = 1000 / MUTATIONS_PER_SECOND; // 250ms between each mutation
const TOTAL_REQUESTS = 4000; // Total number of requests to send

// Counter for tracking requests
let requestCount = 0;
let successCount = 0;
let errorCount = 0;
let startTime;
let endTime;
let intervalId;

// Store timestamps for delay calculation
const requestTimestamps = new Map();

// Track first and last message processing times
let firstMessageDelay = null;
let lastMessageDelay = null;

/**
 * Generate a random float number within a range
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} Random float
 */
function getRandomFloat(min, max) {
    return Math.random() * (max - min) + min;
}

/**
 * Generate a random integer within a range
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} Random integer
 */
function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generate a random player name
 * @returns {string} Random player name
 */
function getRandomPlayerName() {
    const names = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry'];
    return names[getRandomInt(0, names.length - 1)];
}

/**
 * Generate a random player color
 * @returns {string} Random player color
 */
function getRandomPlayerColor() {
    const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'cyan'];
    return colors[getRandomInt(0, colors.length - 1)];
}

/**
 * Generate position data within the required range (-10 to 10 for all axes)
 * @returns {Object} Position data
 */
function generatePositionData() {
    return {
        playerName: getRandomPlayerName(),
        playerColor: getRandomPlayerColor(),
        positionX: getRandomFloat(-10, 10).toFixed(4), // Convert to string with 4 decimal places
        positionY: getRandomFloat(-10, 10).toFixed(4),
        positionZ: getRandomFloat(-10, 10).toFixed(4),
        quaternionX: getRandomFloat(-1, 1).toFixed(4),
        quaternionY: getRandomFloat(-1, 1).toFixed(4),
        quaternionZ: getRandomFloat(-1, 1).toFixed(4),
        quaternionW: getRandomFloat(-1, 1).toFixed(4),
        currentGateIndex: getRandomInt(0, 10),
        distanceToNextGate: getRandomFloat(0, 100).toFixed(4),
        finishTime: Math.random() > 0.9 ? getRandomFloat(50, 200).toFixed(4) : null
    };
}

/**
 * Send a GraphQL mutation to update position data
 * @param {Object} data - Position data
 * @param {string} requestId - Unique request ID for tracking
 * @returns {Promise} Promise that resolves with the response
 */
async function sendMutation(data, requestId) {
    // Record the send time for delay calculation
    requestTimestamps.set(requestId, Date.now());
    
    const mutation = `
        mutation {
            setPositionData(
                playerName: "${data.playerName}"
                playerColor: "${data.playerColor}"
                positionX: "${data.positionX}"
                positionY: "${data.positionY}"
                positionZ: "${data.positionZ}"
                quaternionX: "${data.quaternionX}"
                quaternionY: "${data.quaternionY}"
                quaternionZ: "${data.quaternionZ}"
                quaternionW: "${data.quaternionW}"
                currentGateIndex: ${data.currentGateIndex}
                distanceToNextGate: "${data.distanceToNextGate}"
                finishTime: ${data.finishTime !== null ? `"${data.finishTime}"` : null}
            )
        }
    `;

    const response = await fetch(GRAPHQL_ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            query: mutation
        })
    });

    return response.json();
}

/**
 * Send a GraphQL query to get the current position data
 * @param {Object} expectedData - Expected position data to match
 * @param {string} requestId - Request ID to match
 * @returns {Promise} Promise that resolves with the delay in milliseconds
 */
async function sendQuery(expectedData, requestId) {
    const query = `
        query {
            positionData {
                playerName
                playerColor
                position {
                    x
                    y
                    z
                }
                quaternion {
                    x
                    y
                    z
                    w
                }
                raceProgress {
                    currentGateIndex
                    distanceToNextGate
                }
                finishTime
            }
        }
    `;

    const startTime = Date.now();
    
    const response = await fetch(GRAPHQL_ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            query: query
        })
    });

    const result = await response.json();
    const endTime = Date.now();
    
    // Check if the returned data matches what we sent
    if (result.data && result.data.positionData) {
        const positionData = result.data.positionData;
        
        // Check if the position matches what we sent (within a small tolerance)
        const positionMatches = 
            Math.abs(parseFloat(positionData.position.x) - parseFloat(expectedData.positionX)) < 0.001 &&
            Math.abs(parseFloat(positionData.position.y) - parseFloat(expectedData.positionY)) < 0.001 &&
            Math.abs(parseFloat(positionData.position.z) - parseFloat(expectedData.positionZ)) < 0.001;
            
        if (positionMatches) {
            // Return the processing delay
            const sendTime = requestTimestamps.get(requestId);
            if (sendTime) {
                requestTimestamps.delete(requestId); // Clean up
                return endTime - sendTime;
            }
        }
    }
    
    // If data doesn't match or there was an error, return -1 to indicate failure
    return -1;
}

/**
 * Display final results and exit
 */
async function displayFinalResults() {
    endTime = Date.now();
    const totalTimeMs = endTime - startTime;
    const totalTimeSec = totalTimeMs / 1000;
    
    console.log(`\n=== Stress test completed ===`);
    console.log(`Total time for ${TOTAL_REQUESTS} mutations: ${totalTimeMs} milliseconds (${totalTimeSec.toFixed(2)} seconds)`);
    console.log(`Average requests per second: ${(TOTAL_REQUESTS / totalTimeSec).toFixed(2)}`);
    console.log(`Successful requests: ${successCount}`);
    console.log(`Failed requests: ${errorCount}`);
    
    // Display first and last message processing speeds
    if (firstMessageDelay !== null) {
        console.log(`First message processing delay: ${firstMessageDelay}ms`);
    }
    if (lastMessageDelay !== null) {
        console.log(`Last message processing delay: ${lastMessageDelay}ms`);
    }
    
    // Exit after a short delay to ensure all output is displayed
    setTimeout(() => {
        process.exit(0);
    }, 100);
}

/**
 * Run a single stress test iteration
 */
async function runIteration() {
    if (requestCount >= TOTAL_REQUESTS) {
        // Clear the interval first
        clearInterval(intervalId);
        
        // Display final results
        await displayFinalResults();
        return;
    }

    requestCount++;
    const data = generatePositionData();
    const requestId = `req_${requestCount}`;
    
    try {
        // Send mutation
        await sendMutation(data, requestId);
        
        // Immediately send query to check position and calculate delay
        const delay = await sendQuery(data, requestId);
        
        successCount++;
        
        // Track first and last message delays
        if (requestCount === 1) {
            firstMessageDelay = delay;
        }
        if (requestCount === TOTAL_REQUESTS) {
            lastMessageDelay = delay;
        }
        
        if (delay >= 0) {
            console.log(`Request ${requestCount}/${TOTAL_REQUESTS}: Success - Player ${data.playerName} at Position(${parseFloat(data.positionX).toFixed(2)}, ${parseFloat(data.positionY).toFixed(2)}, ${parseFloat(data.positionZ).toFixed(2)}) - Processing delay: ${delay}ms`);
        } else {
            console.log(`Request ${requestCount}/${TOTAL_REQUESTS}: Success - Player ${data.playerName} at Position(${parseFloat(data.positionX).toFixed(2)}, ${parseFloat(data.positionY).toFixed(2)}, ${parseFloat(data.positionZ).toFixed(2)}) - Query response didn't match sent data`);
        }
    } catch (error) {
        errorCount++;
        console.error(`Request ${requestCount}/${TOTAL_REQUESTS}: Error - ${error.message}`);
    }
}

/**
 * Start the stress test
 */
function startStressTest() {
    console.log(`Starting stress test with ${TOTAL_REQUESTS} requests at ${MUTATIONS_PER_SECOND} mutations/second`);
    console.log(`Target endpoint: ${GRAPHQL_ENDPOINT}`);
    startTime = Date.now();
    
    intervalId = setInterval(runIteration, INTERVAL_MS);
}

// Start the stress test
startStressTest();