<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Insert description here">
    <link rel="stylesheet" type="text/css" href="style.css">
    <title>HFC Tuition Calculator</title>
</head>

<body>

     <h1>Tuition Calculator - Fall 2025 Semester</h1>

    <?php
//get data from input for tuition calculator
    $residency = mb_substr($_POST['residency'], 0,2);
    $lower = mb_substr($_POST['lower'], 0,2);
    $upper = mb_substr($_POST['upper'], 0,2);
    $faid = mb_substr($_POST['faid'], 0,3); #3 allows 3 characters entered

//input validation
    if ($lower == 0 and $upper == 0)
    {
        echo "<p>You entered 0 credit hours. Tuition cost is: $0. 
                <a href=\"javascript:history.go(-1)\">Go back to re-enter
                credit hours</a></p>";
    }
//tuition calculation
    if ($residency == "id")
    {
        $residency = "in-district";
        $tuition = ($lower * 119) + ($upper * 200) + (($lower + $upper) * 24) + 50 + 60;
    }
    else if ($residency == "od")
    {
        $residency = "out-of-district";
        $tuition = ($lower * 208) + ($upper * 265) + (($lower + $upper) * 24) + 50 + 60;
    }
    else if ($residency == "os")
    {
        $residency = "Out-of-State/International";
        $tuition = ($lower * 301) + ($upper * 350) + (($lower + $upper) * 24) + 50 + 60;
    }

//final output
// final output from professor noting
//if ($total != 0)
//      echo "<p>Total $residency tuition for $lower lower level credit hours and 
//          $upper upper level credit hours is $" . number_format ($tuition, 2) . "</p>"


    echo "<p>Total $residency tuition for $lower lower level credit hours and
            $upper upper level credit hours is $" . number_format($tuition, 2) . "</p>";
    if ($faid == "yes")
    {
        echo '<p>Financial aid information: </p>
            <ul>
                <li><a href="https://www.hfcc.edu/financial-aid">Financial Aid</a>
                <li><a href="https://foundation.hfcc.edu/scholarships">Scholarships</a>
                <li><a href="https://www.hfcc.edu/payment/ez-pay">EZ Pay Information</a>
            </ul>';
    }

// $residency = mb_substr($_POST['residency'],0,2);
// if ($residency == "id")
//      $tuition = number_format (($lower * 119) + ($upper *200),2);
// else if ($residency == "od")
//      $tuition = number_format ((lower * 208) + ($upper * 265),2);
// if ($residency == 0 amd $upper == 0)
//      $regFee= 0;
// else
//      $regFee= 50;
//
// if ($lower == 0 and $upper == 0)
//      $infoFee = 0;
// else
//      $infoFee= 60;


    ?>

</body>
</html>