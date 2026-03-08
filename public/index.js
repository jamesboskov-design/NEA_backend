// Importing html elements from index.js
const modal = document.getElementById("modal");
const modalNoLogin = document.getElementById("modalNoLogin");
const button = document.getElementById("analysisButton");
const cross = document.getElementById("closeButton")
const crossNoLogin = document.getElementById("closeButtonNoLogin")
const meanSentence = document.getElementById("meanSentence")
const standardDeviationSentence = document.getElementById("standardDeviationSentence")
const byDayChart = document.getElementById("byDayChart")
const scoresByDayChart = document.getElementById("scoresByDayChart");
const normalChart = document.getElementById("normalChart");
const lastFiveText = document.getElementById("lastFiveText");
const linearChart = document.getElementById("linearChart"); 

// Defining an array for names of the days of the week
const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

// Defining variable to be unpacked from the backend api call
let scores = [] // array of user's scores
let timesElapsed = [] // array of user's total time spent on each quiz
let dates = [] // array containing which date each quiz was taken on
let daysOfTheWeek = [] // what day of the week the user took each quiz, 0 = sunday, 1 = monday and so on
let quizDataLength = 0 // How many quizzes the user has taken

// defining vars for calculateMeanAndStandardDeviation func
let mean = 0
let standardDeviation = 0

// gets whether the user is logged in, returns var that evals to true or false
async function getUserLoggedInStatus() {
    const response = await fetch("/isUserLoggedIn");
    const result = await response.json();
    return result
}

// gets the user's quiz data USER MUST BE LOGGED IN OTHERWISE WILL THROW AN ERROR
async function getQuizData() {
    const response = await fetch("/getQuizData")
    const result = await response.json()
    return result
}

// main func for this script
async function init() {
    userLoggedInStatus = (await getUserLoggedInStatus()).loggedIn // evals to true if logged in false if not
    
    // checks if analysis button is clicked
    button.onclick = () => {
        if(userLoggedInStatus) { // if the user is logged in display the main modal
            modal.style.display = "block";

        } else { // if the user is not logged in display the not logged in version of the analysis modal
            modalNoLogin.style.display = "block";
        }
    }

    // closes the modal if the cross in the top right corner is clicked for both logged in and not logged in modals
    cross.onclick = () =>  {
        modal.style.display = "none";
    }
    crossNoLogin.onclick = () =>  {
        modalNoLogin.style.display = "none";
    }

    if (userLoggedInStatus) { // checks user is logged in
        quizData = Array.from(await getQuizData()) // imports user's quiz data
        
        // unpacks the data returned into more usable arrays, for all arrays the same position represents the same quiz
        // e.g. timeElapsed[0] and scores[0] refer to the same quiz
        quizData.forEach(quiz => {
            scores.push(quiz["score"])
            timesElapsed.push(quiz["timeTaken"])
            let dateCompleted = new Date(quiz["dateCompleted"])
            dates.push(dateCompleted)
            daysOfTheWeek.push(dateCompleted.getDay())
        });
        quizDataLength = quizData.length // sets quiz data length
        
        // mean and sd
        meanAndSD = calculateMeanAndStandardDeviation(scores, quizDataLength)
        mean = meanAndSD[0]
        standardDeviation = meanAndSD[1]

        meanSentence.innerText = "On average you score " + mean + " points"
        standardDeviationSentence.innerText = "With a standard deviation of " + standardDeviation + " points"

        // day of the week bar chart
        renderScoreByDayBarChart(scores, daysOfTheWeek)
        renderNormalDistBarChart(scores, mean, standardDeviation)
        lastFiveQuizzesVsAll(scores, mean)
        resultsOverTime(scores, dates)
    }
}

// this func calcs mean and sd, returns it like so: [mean, sd]
calculateMeanAndStandardDeviation = (events, eventsLength) => { // takes an arr of ints and the length of the arr
    total = 0
    squaredTotal = 0
    events.forEach(occurence => { // adds the value and squared value of the current event to relevant totals for each event
        total += occurence
        squaredTotal += Math.pow(occurence, 2)
    })

    mean = total/eventsLength // calcs mean
    variance = (squaredTotal/eventsLength)-Math.pow(mean, 2) // calcs variance
    standardDeviation = Math.pow(variance, 0.5) // roots variance to get sd

    return [mean, standardDeviation]
}

// creates and renders a chart that compares how the user has scored in aggregate on different days of the week
renderScoreByDayBarChart = (scores, daysCompleted) => { // takes in the arr of scores and arr of days of the week
    let scoreByDay = [0, 0, 0, 0, 0, 0, 0] // will hold aggregate scores on every day of the week, 0 = sunday, 1 = monday and so on
    for(let i = 0; i<scores.length; i++){ // adds each score to the total for the day it was completed on
        scoreByDay[daysCompleted[i]] += scores[i]
    }

    new Chart(scoresByDayChart, { // plots the bar chart, with days on the x axis and aggregate scores on the y axis
        type: "bar",
        data: {
            labels: dayNames,
            datasets: [{
                label: "Score",
                data: scoreByDay,
                backgroundColor: "rgba(75, 192, 192, 0.2)",
                borderColor: "rgba(75, 192, 192, 1)",
                borderWidth: 1
            }]
        }
    });
};

// creates and renders a chart which shows the density of different scores by the user overlayed with a normal dist of their densitses
// based on the score's mean and sd
renderNormalDistBarChart = (scores, mean, standardDeviation) => { // takes in arr of scores, mean of scores and sd of scores
    potentialScores = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110] // list of all the scores the user could get
    achievedScores = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] // list of how many times the user achieved each of those scores

    scores.forEach(score => { // for each score the user got, this loop adds one to the corresponding position in achievedScores
        achievedScoresIndex = score/10
        achievedScores[achievedScoresIndex] += 1
    })

    let normalValues = [] // list for the coordinates of a number of points on the normal dist curve that will be plotted

    for(let i=0; i<121; i++){ // from 0 to 120, this loop calculates the y value of the normal dit pdf at that point
        // and then creates a coord which is then appended to normal values
        normalValues.push({
            x: i/10,
            y: Nx(i, mean, standardDeviation), // calls the func which calcs the y value of the normal dist pdf at the given x value
        })
    }

    // plots the chart, containing a bar chart of the actual distribution of scores as well as the normal dist of scores
    new Chart(normalChart, {
        data: {
            labels: potentialScores,
            datasets: [
                // actual dist
                {
                    type: "bar",
                    label: "scores",
                    data: achievedScores,
                },
                // normal dist
                {
                    type: "line", // have to us line chart for the normal dist
                    label: "normal distribution",
                    data: normalValues,
                    tension: 0.4, // makes the line chart look more like a curve
                    pointRadius: 0,
                    fill: false,
                    parsing:false,
                }
            ]
        }
    })
};

// calcs height of normal pdf at x, plugging in numbers to formula
Nx = (x, mu, sigma) => { // takes in value of x, mean and sd
    let coef = 1/(sigma*Math.sqrt(2*Math.PI))
    let ex = Math.pow(Math.E, -1*(Math.pow(x-mu, 2))/(2*Math.pow(sigma, 2)))
    return coef*ex
}

// inserts text into the modal comparing mean score over last 5 games to overall mean score
lastFiveQuizzesVsAll = (scores, mean) => { // takes in arr of scores and mean of scores
    
    let lastFiveScores = [] // array for the five most recent quiz scores by the user
    for(let i=-1; i>-6; i-=1){ // adds previous 5 scores to lastFiveScores
        lastFiveScores.push(scores[scores.length + i]) 
    }

    // gets mean of last 5 scores
    const temp = calculateMeanAndStandardDeviation(lastFiveScores, 5)
    const lastFiveScoresMean = temp[0]

    // chooses which sentence to insert into modal based on how the lastFiveScoresMean compares to the overall mean
    if(lastFiveScoresMean > mean){
        lastFiveText.innerText = "Your mean in the last five quizzes is " + lastFiveScoresMean + " up from " + mean + " overall."
    } else if(lastFiveScoresMean < mean) {
        lastFiveText.innerText = "Your mean in the last five quizzes is " + lastFiveScoresMean + " down from " + mean + " overall."
    } else {
        lastFiveText.innerText = "Your mean in the last five quizzes is the same as overall at, " + lastFiveScoresMean + " keepin' it steady"
    }
}

// creates and renders a scatterplot of user's scores over time, overlayed with a line of best fit
resultsOverTime = (scores, dates) => { // takes in an arr of scores and an arr of dates
    let timeSinceFirst = [0] // holds how long since the first quiz each quiz has been taken
    let total = 0

    for(let i = 0; i<scores.length -1; i++){ // loops through the dates, calculates and pushes to timeSinceFirst the time since the first quiz for each
        const difference = dates[i+1]-dates[i]
        total += difference
        timeSinceFirst.push(total)
    }

    // currently timeSinceFirst holds values in the hundreds of thousands to millions, converting it to 1-100
    const reducer = timeSinceFirst[timeSinceFirst.length-1]/100
    timeSinceFirst = timeSinceFirst.map(t => t / reducer)

    // uses func to calc gradient and y intercept of line of best fit
    const temp = calculateLineOfBestFit(timeSinceFirst, scores)
    const m = temp[0]
    const c = temp[1]

    // format points for plotting to scatter plot
    let scatterPoints = []
    for(let i = 0; i<scores.length; i++){
        scatterPoints.push({
            x: timeSinceFirst[i],
            y: scores[i],
        })
    }

    // creating points for the line of best fit to be drawn between
    const point1 = {
        x: 0,
        y: c,
    }
    
    const finalx = timeSinceFirst[timeSinceFirst.length-1] // gets the value of the total time passed between the first and last quiz
    // this is used to calculate the end point for the line of best fit
    const point2 = {
        x: finalx,
        y: finalx*m + c
    }

    // contains points of line of best fit, ready to be passed into chart.js
    const linePoints = [point1, point2]

    new Chart(linearChart, { // creates charts
        data: {
            datasets: [
                // scatter plot
                {
                type: "scatter",
                label: "scores",
                data: scatterPoints,
            }, 
            // line of best fit
            {
                type: "line",
                label: "line of best fit",
                data: linePoints,
                pointRadius: 0,
                fill: false,
                parsing:false,
            }],
        }
    })
}

// calculates gradient and y intercept of line of best fit using least sum of squares
calculateLineOfBestFit = (x, y) => { // takes in two arrs of same length
    const mux = calculateMeanAndStandardDeviation(x, x.length)[0] // gets mean of x
    const muy = calculateMeanAndStandardDeviation(y, y.length)[0] // gets mean of y

    // plugging x, y, mean of x and mean of y into mathematical proccess
    const sxy = Sxy(x, y, mux, muy) 
    const sxx = Sxy(x, x, mux, mux)

    // using outputs from the proccess to calculate gradient and y intercept
    const m = sxy/sxx // gradient of line of best fit
    const c = muy-m*mux // y intercept of line of best fit

    return [m, c]
}

// mathematical proccess useful in calculating line of best fit
Sxy = (x, y, mux, muy) => { // takes in arrs x and y of same length and the mean of x and y
    let sxy = 0
    for(let i=0; i<x.length; i++) {
        sxy += (x[i]-mux)*(y[i]-muy)
    }
    return sxy
}

// calls main funciton
init()