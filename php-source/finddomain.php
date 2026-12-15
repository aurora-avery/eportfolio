<?php
// Sanitize the input
$email = filter_input(INPUT_POST, 'email', FILTER_SANITIZE_STRING);

// Truncate any characters beyond 25
$email = substr($email, 0, 25);

// Validate the email format
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    exit('<p>Invalid email address. Please go back and re-enter.</p>');
}

// Extract the domain name
$domain = substr(strrchr($email, "@"), 1);

// Check if the domain matches hawkmail.hfcc.edu
if ($domain === "hawkmail.hfcc.edu") {
    echo "<p>Your email address comes from the correct domain name: hawkmail.hfcc.edu</p>";
} 
else {
    echo "<p>Your email address did not come from the correct domain name.</p>";
}
?>