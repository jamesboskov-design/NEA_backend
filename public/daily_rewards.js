const currentMonth = (new Date()).getMonth() // gets what month it currently is
const currentDay = (new Date()).getDate() // gets what day of the month it currently is

// gets html elements from daily_rewards.ejs
const days = document.getElementsByClassName("days")[0]
const monthName = document.getElementById("monthName") 
const notLoggedInMessage = document.getElementById("notLoggedInMessage")

// defines how many days more than 28 each month has, in the keys 0 is january, 1 is february and so on
const extraDays = {
    0: 3,
    1: 0,
    2: 3,
    3: 2,
    4: 3,
    5: 2,
    6: 3,
    7: 3,
    8: 2,
    9: 3,
    10: 2,
    11: 3,
}

// links the names of the days of the month to their numerical values acording to (new Date()).getMonth()
const montNames = {
    0: "January",
    1: "February",
    2: "March",
    3: "April",
    4: "May",
    5: "June",
    6: "July",
    7: "August",
    8: "september",
    9: "October",
    10: "November",
    11: "December",
}

// gets whether the user is logged in, returns var that evals to true or false
async function getUserLoggedInStatus() {
    const response = await fetch("/isUserLoggedIn");
    const result = await response.json();
    return result
}

// gets which days this user has claimed the daily reward
async function getDaysClaimed() {
    const response = await fetch("/getDaysClaimed");
    const result = await response.json();
    return result
}

// main func for daily rewards webpage
async function init() {
    userLoggedInStatus = (await getUserLoggedInStatus()).loggedIn // retrieves whether the user is logged in
    daysClaimedJson = await getDaysClaimed() // gets data on which days this user has claimed the daily reward

    // currently the days claimed is a json, I would much prefer an array so I am unpacking it
    let daysClaimed = []
    
    daysClaimedJson.forEach(dayClaimed => { // loops through each element in the json and adds it's value to an array
        daysClaimed.push(dayClaimed["dateClaimed"])
    });

    if(!userLoggedInStatus) { // if the user is not logged in will tell them to log in
        notLoggedInMessage.innerText = "Please log in to use the daily reward feature"
    } else {
    // gets constants to be used in making the calendar
    monthName.innerText = montNames[currentMonth]
    extraDaysToday = extraDays[currentMonth]

    // creates the 1st of the month through the 21st
    for(let i=1; i<22; i++) {
        let newDay = document.createElement('li');
        newDay.innerText = (i).toString()
        newDay.id = "day" + (i).toString() // gives each day a unique id in the form dayX where X is a day of the month

        days.appendChild(newDay)
    }

    // creates the 22nd through 28th
    for(let i=1; i<8; i++) {
        let newDay = document.createElement('li');
        newDay.innerText = (21+i).toString()
        newDay.id = "day" + (21+i).toString()

        if(i>extraDaysToday) {
            newDay.classList.add("doubleBottomBorder") // if there is no element beneath the day, will make border twice as thick to compensate
        }
        days.appendChild(newDay)
    }

    //creates days 29 through 31, if necesary
    for(let i=1; i<extraDaysToday+1; i++) {
        let newDay = document.createElement('li');
        newDay.innerText = (28+i).toString()
        newDay.id = "day" + (28+i).toString()

        if(i==extraDaysToday) {
            newDay.classList.add("doubleRightBorder") // if no day to right of that day, double the right border to compensate
        }
        days.appendChild(newDay)
    }

    // if that day has been claimed, adds tick to that box, otherwise adds cross
    for(let i=1; i<currentDay; i++) {
        // gets relevant li element
        dayInQuestion = document.getElementById("day" + i)

        // creates tick cross and linebreak
        let lineBreak = document.createElement("br")
        dayInQuestion.appendChild(lineBreak)

        let tick = document.createElement('img');
        tick.setAttribute("src", "check.png")
        tick.classList.add("image")

        let cross = document.createElement('img');
        cross.setAttribute("src", "cross.png")
        cross.classList.add("image")

        // appends tick or cross based on whether that day has been claimed
        if(daysClaimed.includes(i)) {
            dayInQuestion.appendChild(tick)
        } else {
            dayInQuestion.appendChild(cross)
        }
    }

    // defines linebreak
    let lineBreak = document.createElement("br")

    // gets html element for current day
    const today = document.getElementById("day" + (currentDay.toString()))

    // if days claimed does not include today, allow user to claim their daily reward
    if(!daysClaimed.includes(currentDay)){
        // creates claim daily reward button
        let claimButton = document.createElement('button'); 
        claimButton.classList.add("btn")

        claimButton.innerText = "Claim daily reward"
        today.appendChild(lineBreak)
        today.appendChild(claimButton)

        // listen for if button is clicked
        claimButton.addEventListener("click", e => {
            localStorage.setItem("dailyRewardBonus", 10); // add daily reward to local storage, accessed in game.js
            
            fetch("/claimReward", { // tell backend daily reward has been claimed today
                method : "POST",
                body : JSON.stringify({
                    monthClaimed: currentMonth,
                    dayClaimed: currentDay
                }),
                headers : {
                    "Content-type": "application/json; charset=UTF-8"
                }
            });
        })
    } else { // if user has already claimed their daily reward, tell them to wait for tomorrow
        let denialText = document.createElement('h3');
        denialText.innerText = "Daily reward already claimed, come back tomorrow"
        today.appendChild(lineBreak)
        today.appendChild(denialText)
    }
    }
}

// runs main func
init()