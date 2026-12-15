<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Day Lookup Form</title>

    <style>
        .form-container {
            width: 320px;
            padding: 15px;
            border: 1px solid #aaa;
            border-radius: 6px;
            background-color: #f9f9f9;
        }

        .form-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 12px;
        }

        .form-row label {
            width: 140px;
            font-weight: bold;
        }

        .form-row input {
            width: 140px;
        }

        input[type="submit"] {
            width: 100%;
            padding: 10px;
            margin-top: 10px;
            font-size: 16px;
        }
    </style>
</head>
<body>

<h2>Find a Day of the Week Date Loop</h2>

<div class="form-container">
    <form action="days2.php" method="get">

        <div class="form-row">
            <label for="month">Enter Month (MM):</label>
            <input type="number" id="month" name="month" min="1" max="12" required>
        </div>

        <div class="form-row">
            <label for="day">Enter Day (DD):</label>
            <input type="number" id="day" name="day" min="1" max="31" required>
        </div>

        <div class="form-row">
            <label for="start">Enter Start Year (YYYY):</label>
            <input type="number" id="start" name="start" min="1850" max="2010" required>
        </div>

        <div class="form-row">
            <label for="end">Enter End Year (YYYY):</label>
            <input type="number" id="end" name="end" min="1850" max="2010" required>
        </div>

        <input type="submit" value="Find">

    </form>
</div>

</body>
</html>

