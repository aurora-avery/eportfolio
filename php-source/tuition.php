<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Tuition Calculator">
    <link rel="stylesheet" type="text/css" href="css/custom2.css">
    <title>HFC Tuition Calculator</title>
</head>

<body>

     <h1>Tuition Calculator - Fall 2025 Semester</h1>

     <form action="tuition2.php" method="post">

        <p>Residency:<br>
    
            <select name="residency">
                <option value="id">In-District</option>
                <option value="od">Out-of-District</option>
                <option value="os">Out-of-State/International</option>
            </select>
        </p>

        <p>100-200 Credit Hours: <br>
    
            <input type="number" name="lower" min="0" max="90" value="0" required>
        </p>

        <p>300-400 Credit Hours:<br>
    
            <input type="number" name="upper" min="0" max="90" value="0" required>
        </p>

        <p>Would you like financial aid information?<br>
            
            <select name="faid">
                <option value="yes">Yes</option>
                <option value="no">No</option>
            </select>
        </p>

        <p>
            <input type="submit" value="Calculate">
        </p>

    </form>

</body>
</html>