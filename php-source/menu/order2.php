<!DOCTYPE html>
<html>
 <head>
	<meta charset="UTF-8">
	<meta name="keywords" content="CIS Restaurant, Lunch Menu">
		<meta name="description" content="CIS Restaurant: Lunch Menu">
	<title>CIS Restaurant Menu</title>
	<link rel="stylesheet" type="text/css" href="style.css">
</head>

<body>

<div id="container">

<div class="image-wrapper">
	<p><img class="noshow, scale-image" src="header.jpg" alt="Photo of inside of CIS 122 restaurant"></p>
</div>

<?php
// retrieve the payment information from the previous form
// save that data into PHP variables so we can save it in a database table
$firstname =mb_substr($_POST['firstname'],0,30);
$lastname =mb_substr($_POST['lastname'],0,30);
$phone1 =mb_substr($_POST['phone1'],0,3);
$phone2 =mb_substr($_POST['phone2'],0,3);
$phone3 =mb_substr($_POST['phone3'],0,4);
$email =mb_substr($_POST['email'],0,35);
$CardType =mb_substr($_POST['CardType'],0,10);
$CardNumber =mb_substr($_POST['CardNumber'],0,24);
$zipcode =mb_substr($_POST['zipcode'],0,5);
$subtotal =mb_substr($_POST['subtotal'],0,7);
$total =mb_substr($_POST['total'],0,7);
$taxes =mb_substr($_POST['taxes'],0,7);
$discount =mb_substr($_POST['discount'],0,7);
$couponcode =mb_substr($_POST['couponcode'],0,5);

// get the date from the server
$date = date('Y-m-d H:i:s');

// database login credentials
include('../../connect.php');

// Establish database connection with PDO
try {
  $DBH = new PDO("mysql:host=$host;dbname=$database", $username, $password);
}
catch(PDOException $e) {
    echo $e->getMessage();
}

// Use of PHP PDO prepared statements to prevent SQL injection
// Insert into payment table
$sql =$DBH->prepare("INSERT INTO payment VALUES (NULL, :firstname, :lastname,
:phone1, :phone2, :phone3, :email, :CardType, :CardNumber, :zipcode, :subtotal, :taxes,
:discount, :total, :couponcode, :date)");
$sql->execute( array(':firstname'=>$firstname, ':lastname'=>$lastname,
':phone1'=>$phone1, ':phone2'=>$phone2, ':phone3'=>$phone3, ':email'=>$email,
':CardType'=>$CardType, ':CardNumber'=>$CardNumber, ':zipcode'=>$zipcode,
':subtotal'=>$subtotal, ':taxes'=>$taxes, ':discount'=>$discount, ':total'=>$total,
':couponcode'=>$couponcode, ':date'=>$date ) )or die(print_r($sql->errorInfo(),
true));

// Get payment_id from newly placed order
$payment_id = $DBH->lastInsertId();

// Insert records into orders table
if (!empty($_POST['wings'])) {
$wings=$_POST['wings'];
$sql =$DBH->prepare("INSERT INTO orders VALUES (NULL, :payment_id, 'Boneless
Wings and Skins Sampler', :wings)");
$sql->execute( array(':payment_id'=>$payment_id, ':wings'=>$wings) )or
die(print_r($sql->errorInfo(), true));
}

if (!empty($_POST['nachos'])) {
	$nachos=$_POST['nachos'];
	$sql =$DBH->prepare("INSERT INTO orders VALUES (NULL, :payment_id, 'Three Cheese Nachos', :nachos)");
	$sql->execute( array(':payment_id'=>$payment_id, ':nachos'=>$nachos) )or die(print_r($sql->errorInfo(), true));
}
 
if (!empty($_POST['dip'])) {
	$dip=$_POST['dip'];
	$sql =$DBH->prepare("INSERT INTO orders VALUES (NULL, :payment_id, 'Spinach Artichoke Dip', :dip)");
	$sql->execute( array(':payment_id'=>$payment_id, ':dip'=>$dip) )or die(print_r($sql->errorInfo(), true));
}
 
 
if (!empty($_POST['quesadilla'])) {
	$quesadilla=$_POST['quesadilla'];
	$sql =$DBH->prepare("INSERT INTO orders VALUES (NULL, :payment_id, 'Santa Fe Chicken Quesadilla', :quesadilla)");
	$sql->execute( array(':payment_id'=>$payment_id, ':quesadilla'=>$quesadilla) )or die(print_r($sql->errorInfo(), true));
}
 
if (!empty($_POST['chips'])) {
	$chips=$_POST['chips'];
	$sql =$DBH->prepare("INSERT INTO orders VALUES (NULL, :payment_id, 'Chips and Salsa', :chips)");
	$sql->execute( array(':payment_id'=>$payment_id, ':chips'=>$chips) )or die(print_r($sql->errorInfo(), true));
}
 
 
if (!empty($_POST['calamari'])) {
	$calamari=$_POST['calamari'];
	$sql =$DBH->prepare("INSERT INTO orders VALUES (NULL, :payment_id, 'Fried Calamari', :calamari)");
	$sql->execute( array(':payment_id'=>$payment_id, ':calamari'=>$calamari) )or die(print_r($sql->errorInfo(), true));
}

echo "<p>Order successfully placed. Order #$payment_id</p>";
// Close database connection
$DBH = null;



?>

</div>

</body>
</html>