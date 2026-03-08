// importing html elements on = document.getElementById("question");
const choices = Array.from(document.getElementsByClassName("choice-text"));
const choiceContainers = Array.from(document.getElementsByClassName("choice-container"));
const progressText = document.getElementById("progressText");
const scoreText = document.getElementById("score");
const timerText = document.getElementById("timer");
const progressBarFull = document.getElementById("progressBarFull");

let answeredQ = false // checks if user has already answered the question
let currentQuestion = {}; // stores the current question
let acceptingAnswers = false; // set to false when user should not be able to input an answer
let score = 0 // holds the user's score
let questionCounter = 0; // holds the number of questions the user has answered
let availableQuestions = []; // holds all the questions that the next question can be selected from
let total_time_elapsed = 0 // holds how much time the user has taken to answer questions in total

// this code sets the value of the daily bonus in game.js
let DAILY_BONUS = 0 // if the user has claimed their daily bonus before this quiz, this will equal ten, else it will equal 0
try {
    DAILY_BONUS = localStorage.getItem("dailyRewardBonus")
    localStorage.setItem("dailyRewardBonus", 0);

} catch (err) { // if daily bonus not in local mem, sets it to zero
    DAILY_BONUS = 0
}



let questions = [] // holds questions imported from API

// converts HTML codes in text into their intended text
const decodeHTML = txt => { // takes in a string
    const html = document.createElement("textarea"); // creates a html element
    html.innerHTML = txt; // passes the input into the text of the html element
    return html.innerText; // returns the text of the html element, this proccess magically gets rid of HTML codes
}

fetch("https://opentdb.com/api.php?amount=10&type=multiple") // url of opendb trivia API
    .then( res => {
            return res.json();
                })
    .then(loadedQuestions => {
        questions = loadedQuestions.results.map( loadedQuestion => { // gets the questions from the API and then formats them into the format my code wants
            const decoded_question = decodeHTML(loadedQuestion.question) // gets rid of HTML codes in question text
            const formattedQuestion = {
                question: decoded_question
            }
            let answerChoices = [...loadedQuestion.incorrect_answers];
            formattedQuestion.answer = Math.floor(Math.random()*4)+1; // creates position of correct answer at random
            answerChoices.splice(formattedQuestion.answer -1, 0, loadedQuestion.correct_answer); // inserts the correct answer into the arr
            answerChoices.forEach((choice, index) => {
                formattedQuestion["choice" + (index+1)] = decodeHTML(choice); // gets rid of HTML codes in choice text
            })
            return formattedQuestion
        })
        startGame() // starts the game
    })
    .catch(err => { // if the API does not return the correct output, stops js from throwing an error
        console.error(err)
    });

//CONSTS
const CORRECT_BONUS = 10;
const MAX_QUESTIONS = 10;
const TIMERLENGTH = 20;

const startGame = () => { // starts the game
    // setting initial state of the game
    questionCounter = 0;
    score = Number(DAILY_BONUS);
    scoreText.innerText = score
    availableQuestions = [...questions];
    getNewQuestion(); // starts asking questions to the user
}

const getNewQuestion = () => {
    if(availableQuestions.length == 0 || questionCounter > MAX_QUESTIONS-1){ // checks if it is time to end the quiz

        localStorage.setItem("quizScore", score); // sets the quizzes score in local storage

        fetch("/quizData", { // sends quiz data to backend
            method : "POST",
            body : JSON.stringify({
                score: score,
                time_elapsed: total_time_elapsed,
                date_of_completion: new Date()
            }),
            headers : {
                "Content-type": "application/json; charset=UTF-8"
            }
        });

        // go to the end page
        return window.location.assign("/end")
    };
    // this section only runs if all questions haven't been asked

    // starts the timer for the question
    timer(TIMERLENGTH)

    questionCounter++; // increments question counter
    progressText.innerText = "question " + questionCounter + "/" + MAX_QUESTIONS;
    // update the progress bar
    progressBarFull.style.width = ((questionCounter/MAX_QUESTIONS)*100).toString() + "%"

    const questionIndex = Math.floor(Math.random() * availableQuestions.length); // randomly selects question from the questions array
    currentQuestion = availableQuestions[questionIndex];
    question.innerText = currentQuestion.question; // sets question text to text of current question
    console.log("the correct answer is answer number " + currentQuestion.answer) // gives user hint if they look at console

    choices.forEach(choice => { // modifies text of each choice
        const number = choice.dataset["number"];
        choice.innerText = currentQuestion["choice" + number]
    });

    availableQuestions.splice(questionIndex, 1); // gets rid of question that's been loaded from questions array

    acceptingAnswers = true; // once question is loaded allow the user to input an answer
} 

choiceContainers.forEach(choiceContainer => { // loops through choice containers
    choiceContainer.addEventListener("click", e => { // only runs if a choice has been clicked
        if(!acceptingAnswers) return; // exit out if not accepting answer

        acceptingAnswers = false; // stop accepting answers once user has answered
        const selectedChoice = e.target;
        const selectedAnswer = selectedChoice.dataset["number"]; // get the answer the user selected

        let classToApply = "incorrect";
        if(selectedAnswer == currentQuestion.answer){ // apply the correct class iff the user correctly answered the question
            classToApply = "correct";
        };
        
        if(classToApply == "correct"){
            incrementScore(CORRECT_BONUS) // add to score if the question is answered correctly
        };

        // this section of code makes sure the choice container gets the class to apply, not the choice text
        let target_type = Array.from(selectedChoice.classList)[0];
        let selectedChoiceContainer = null;

        if(target_type == "choice-text"){
            selectedChoiceContainer = selectedChoice.parentElement;
        } else {
            selectedChoiceContainer = selectedChoice;
        };

        selectedChoiceContainer.classList.add(classToApply);

        answeredQ = true // stops timer
        setTimeout( () => { // waits a second then gets the next question
            selectedChoiceContainer.classList.remove(classToApply); 
            getNewQuestion();
        }, 1000);
    })
})

const timer = start_time => { // function that runs the timer, takes in teh amount of time the timer should start with
    timerText.innerHTML = start_time // sets timer text to the initial time
    return incrementTimer(start_time-1) // starts the timer decreasing
}

const incrementTimer = num => { // reduces the timer's time remaining, takes in current amount of time left
    setTimeout( () => { // waits a second
        if(answeredQ){ // if the question has been answered
            answeredQ=false; // resets the variable ready for the next question
            return // stops the timer
        }

        timerText.innerHTML = num; // sets timer's text to the current time remaining
        num-=1; // reduces time remaining by one
        total_time_elapsed+=1; // increases total time for statistics
        if(!num==0){ // if timer isn't finished, run the program again
            incrementTimer(num);
        } else {
            setTimeout( () => { // wait a second
                if (answeredQ) { // checks question hasn't been answered in the one second gap
                    answeredQ=false
                } else {
                    timerText.innerHTML = 0;
                    timeOut() // marks the user's answer as wrong
                };
            }, 1000);
            return;
        };
        }, 1000);
};

const timeOut = () => { // func marks user response as wrong when they run out of time
    acceptingAnswers = false // doesn't allow user to input an answer

    choiceContainers.forEach(choiceContainer => { // makes every choice appear incorrect
        choiceContainer.classList.add("incorrect");

        setTimeout( () => {
            choiceContainer.classList.remove("incorrect"); // makes every choice no longer appear incorrect
        }, 1000);
    });
    setTimeout( () => { // wait a second
        getNewQuestion(); // gets new question
    }, 1000);
};

const incrementScore = num => { // increments the score, takes in a number
    score += num;
    scoreText.innerText = score // outputs the current score to the website
};