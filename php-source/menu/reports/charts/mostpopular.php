<?php include 'header.php'; ?>
<?php include 'content.php'; ?>
<div id="chartContainer"></div>

<?php

// database login credentials
include('../../../../connect.php');
$rownum=0;

// Establish database connection with PDO
try {
  $DBH = new PDO("mysql:host=$host;dbname=$database", $username, $password);
}
catch(PDOException $e) {
    echo $e->getMessage();
}

// Run Query
$sql= "SELECT menuitem AS ITEM, sum(quantity) AS QUANTITY FROM orders 
	   GROUP BY menuitem order by QUANTITY desc limit 5";
$stmt = $DBH->prepare($sql);
$stmt->execute();
$row1 = $stmt->fetch();
$row2 = $stmt->fetch();
$row3 = $stmt->fetch();
$row4 = $stmt->fetch();
$row5 = $stmt->fetch();

    $dataPoints = array(
        array("y" => $row1[1], "label" => $row1[0]),
        array("y" => $row2[1], "label" => $row2[0]),
		array("y" => $row3[1], "label" => $row3[0]),
		array("y" => $row4[1], "label" => $row4[0]),
		array("y" => $row5[1], "label" => $row5[0])
    );

// Close database connection
$DBH = null;

?>

<script type="text/javascript">

    $(function () {
        var chart = new CanvasJS.Chart("chartContainer", {
            theme: "theme2",
            animationEnabled: true,
            title: {
                text: "Most Popular Menu Items Ordered"
            },
            data: [
            {
                type: "column",                
                dataPoints: <?php echo json_encode($dataPoints, JSON_NUMERIC_CHECK); ?>
            }
            ]
        });
        chart.render();
    });
</script>