<!DOCTYPE html>
<html lang="en">
<head>
        <meta charset="UTF-8">
        <meta name="viewport" content=width=device-width, initial-scale=1.0">
        <link rel="stylesheet" type="text/css" href="css/custom2.css">
        <title>Basic PHP</title>
</head>

<body>

    <?php  
    // get data   
    $num1 = mt_rand(1, 12);  //create a variable named $num1
    $num2 = mt_rand(1, 12);  //use the mt rand() function
    $total = $num1 * $num2;

    echo "<p>Random times table: $num1 * $num2 = ____</p>";
    
    ?>
    <script>
        function showValue() {
            const phpValue = "<?php echo 'Answer = ' . $total; ?>";
            document.getElementById('output') .innerText = phpValue;
        }
    </script>    
    <div id="output" style="margin-top: 20px; font-weight: bold;"></div>

    <br>
    <button onclick="showValue()">Show Answer</button>

    <button onclick="location.reload() ;">Try Another Problem</button>
    


</body>
</html>