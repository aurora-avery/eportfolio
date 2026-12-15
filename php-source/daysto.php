<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Date and Time Calculations</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            background-color: #f3f3f3;
            padding: 40px;
        }
        h1 {
            color: #333;
        }
        ol {
            background-color: #fff;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        li {
            margin-bottom: 10px;
            font-size: 18px;
        }
    </style>
</head>
<body>

<h1>Time Calculations</h1>

<ol>
<?php
    // Get current time
    date_default_timezone_set('America/New_York'); // adjust as needed
    $now = new DateTime();

    // 1. Minutes left in the current day
    $endOfDay = new DateTime('tomorrow');
    $interval = $now->diff($endOfDay);
    $minutesLeft = ($interval->h * 60) + $interval->i + ($interval->days * 24 * 60);
    echo "<li>Minutes left in the current day: <strong>$minutesLeft</strong></li>";

    // 2. Days until Election Day (November 7, 2028)
$electionDay = new DateTime('2028-11-07'); // upcoming presidential election date :contentReference[oaicite:1]{index=1}
if ($now > $electionDay) {
    // If current date is past Nov 7, 2028, you might want to compute for next cycle or show message
    echo "<li>Election Day (Nov 7, 2028) has already passed.</li>";
} else {
    $daysUntilElection = $now->diff($electionDay)->days;
    echo "<li>Days until Election Day (Nov 7 2028): <strong>$daysUntilElection</strong></li>";
}


    // 3. Days until Thanksgiving (4th Thursday of November)
    $year = $now->format('Y');
    $thanksgiving = new DateTime("fourth thursday of november $year");
    if ($thanksgiving < $now) {
        // If Thanksgiving has passed, calculate for next year
        $year++;
        $thanksgiving = new DateTime("fourth thursday of november $year");
    }
    $daysUntilThanksgiving = $now->diff($thanksgiving)->days;
    echo "<li>Days until Thanksgiving ($year): <strong>$daysUntilThanksgiving</strong></li>";

    // 4. Days until New Year
    $newYear = new DateTime(($now->format('Y') + 1) . '-01-01');
    $daysUntilNewYear = $now->diff($newYear)->days;
    echo "<li>Days until New Year: <strong>$daysUntilNewYear</strong></li>";
?>
</ol>

</body>
</html>
