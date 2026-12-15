<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Table Builder Form</title>
</head>
<body>

<h2>Create Your Table</h2>

<form action="table2.php" method="get">
    <label for="rows">Number of Rows:</label>
    <input type="number" id="rows" name="rows" min="1" max="999" required><br><br>

    <label for="cols">Number of Columns:</label>
    <input type="number" id="cols" name="cols" min="1" max="999" required><br><br>

    <label for="color">Alternating Row Color:</label>
    <input type="color" id="color" name="color" value="#dddddd" required><br><br>

    <input type="submit" value="Create Table">
</form>

</body>
</html>

