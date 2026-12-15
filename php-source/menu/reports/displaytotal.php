<!DOCTYPE html>
<html>
<head>
        <meta charset="UTF-8">
        <meta name="keywords" content="CIS Restaurant, Lunch Menu">
        <meta name="description" content="CIS Restaurant: Lunch Menu">
        <title>Most Popular Food Items</title>
        <link rel="stylesheet" type="text/css" href=" ../style.css">
</head>
<body>
<div id="container">
<h2 class="blue center">Top 5 Most Popular Menu Items Sold</h2>

<?php
//database login credentials
//$payment_id = mb_substr($_GET['payment_id'],0,8);	
$rownum=1;
 
include('../../../connect.php');

// Establish database connection with PDO
try {
 $DBH = new PDO("mysql:host=$host;dbname=$database", $username, $password);
}
catch(PDOException $e) {
    echo $e->getMessage();
}


//Most popular Menu items code
$sql= "SELECT menuitem AS ITEM, sum(quantity) AS QUANTITY 
	   FROM orders
	   GROUP BY menuitem 
	   ORDER BY QUANTITY desc limit 5";
//foreach must be array, and undefined $result variable

//this is what runs the query
$stmt = $DBH->prepare($sql);
$stmt->execute();
$result = $stmt->fetchAll();

//Output table
echo "<table class=\"table2 tablectr\">";
echo "<tr><th>Menu Item</th><th>Quantity Sold</th></tr>";

foreach($result as $row)
{
	echo '<tr>';
	echo "<td>" . $row['ITEM'] . "</td><td>" . $row['QUANTITY'] ."</td>";
	echo "</tr>";
}  
echo "</table>";


// Close database connection
$DBH = null;
?>
<br>
</div>
<br>

</body>
</html>