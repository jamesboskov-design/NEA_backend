const finalScore = document.getElementById("finalScore"); // gets the element to write the final score to

quizScore = localStorage.getItem("quizScore") // gets the user's score from local storage
finalScore.innerText = quizScore // writes the user's score to the relevant html element