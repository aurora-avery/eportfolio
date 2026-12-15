<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Grade Calculator">
    <link rel="stylesheet" type="text/css" href="css/custom2.css">
    <title>Grade Calculator</title>
</head>

<!-- This is used for Exam#2/Grade Calculator -->

<body>

     <h1>Grade Calculator - Fall 2025 Semester</h1>

     <form action="grade2.php" method="post">

     <table>
        <tr>
            <td>Homework #1</td>
            <td><input type="number" name="hw1" min="0" max="75" step=".01" value="0"></td>
        </tr>
        <tr>
            <td>Homework #2</td>
            <td><input type="number" name="hw2" min="0" max="80" step=".01" value="0"></td>
        </tr>
        <tr>
            <td>Homework #3</td>
            <td><input type="number" name="hw3" min="0" max="85" step=".01" value="0"></td>
        </tr>
        <tr>
            <td>Homework #4</td>
            <td><input type="number" name="hw4" min="0" max="85" step=".01" value="0"></td>
        </tr>
        <tr>
            <td>Course & Syllabus Quiz</td>
            <td><input type="number" name="q1" min="0" max="20" step=".01" value="0"></td>
        </tr>
        <tr>
            <td>Client Server Quiz</td>
            <td><input type="number" name="q2" min="0" max="20" step=".01" value="0"></td>
        </tr>
        <tr>
            <td>HTML Quiz</td>
            <td><input type="number" name="q3" min="0" max="20" step=".01" value="0"></td>
        </tr>
        <tr>
            <td>CSS Quiz</td>
            <td><input type="number" name="q4" min="0" max="20" step=".01" value="0"></td>
        </tr>
        <tr>
            <td>Internet Web Quiz</td>
            <td><input type="number" name="q5" min="0" max="20" step=".01" value="0"></td>
        </tr>
        <tr>
            <td>Exam #1</td>
            <td><input type="number" name="exam1" min="0" max="105" step=".01" value="0"></td>
        </tr>
        <tr>
			<td><input type="submit" value="Calculate"></td>
			<td></td>
		</tr>

     </table>
        

    </form>

</body>
</html>