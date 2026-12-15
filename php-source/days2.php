<?php
// Sanitize and limit string length
$month = substr(filter_input(INPUT_GET, 'month', FILTER_SANITIZE_NUMBER_INT), 0, 2);
$day   = substr(filter_input(INPUT_GET, 'day', FILTER_SANITIZE_NUMBER_INT), 0, 2);
$start = substr(filter_input(INPUT_GET, 'start', FILTER_SANITIZE_NUMBER_INT), 0, 4);
$end   = substr(filter_input(INPUT_GET, 'end', FILTER_SANITIZE_NUMBER_INT), 0, 4);

// Validate ranges
$month = (is_numeric($month) && $month >= 1 && $month <= 12) ? intval($month) : 1;
$day   = (is_numeric($day)   && $day   >= 1 && $day   <= 31) ? intval($day)   : 1;

$start = (is_numeric($start) && $start >= 1850 && $start <= 2010) ? intval($start) : 1850;
$end   = (is_numeric($end)   && $end   >= 1850 && $end   <= 2010) ? intval($end)   : 1850;

// Ensure start year <= end year
if ($start > $end) {
    $temp = $start;
    $start = $end;
    $end = $temp;
}
?>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Day Results</title>

    <style>
        body {
            font-family: Arial, sans-serif;
        }

        .container {
            width: 420px;
            padding: 15px;
            border: 1px solid #aaa;
            border-radius: 6px;
            background-color: #f9f9f9;
            margin-bottom: 20px;
        }

        h2 {
            margin-top: 0;
        }

        table {
            width: 420px;
            border-collapse: collapse;
            margin-top: 10px;
        }

        th, td {
            padding: 10px;
            border: 1px solid #666;
            text-align: center;
        }

        th {
            background-color: #ddd;
        }
    </style>
</head>
<body>

<div class="container">
    <h2>Day of the Week Results</h2>
    <p><strong>Date:</strong> <?php echo "$month / $day"; ?></p>
    <p><strong>Year Range:</strong> <?php echo "$start to $end"; ?></p>
</div>

<table>
    <tr>
        <th>Year</th>
        <th>Day of the Week</th>
    </tr>

    <?php
    for ($year = $start; $year <= $end; $year++) {

        // Validate the date (handles Feb 29, invalid dates, etc.)
        if (checkdate($month, $day, $year)) {
            $timestamp = strtotime("$year-$month-$day");
            $weekday = date("l", $timestamp);
        } else {
            $weekday = "Invalid Date";
        }

        echo "<tr>
                <td>$year</td>
                <td>$weekday</td>
              </tr>";
    }
    ?>
</table>

</body>
</html>

