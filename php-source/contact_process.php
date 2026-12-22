<?php
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Collect and sanitize form inputs
    $name = htmlspecialchars(strip_tags(trim($_POST['name'])));
    $email = filter_var(trim($_POST['email']), FILTER_SANITIZE_EMAIL);
    $company = htmlspecialchars(strip_tags(trim($_POST['company'])));
    $message = htmlspecialchars(strip_tags(trim($_POST['message'])));

    // Your receiving email address
    $to = "auroraa.develops@gmail.com";
    
    // Set the subject to the company name (or a default if left blank)
    if (!empty($company)) {
        $subject = $company;
    } else {
        $subject = "New Contact Form Submission from " . $name;
    }
    
    // Build the email body
    $body = "You have received a new message from your website contact form.\n\n";
    $body .= "Name: $name\n";
    $body .= "Email: $email\n";
    $body .= "Company: $company\n\n";
    $body .= "Message:\n$message\n";

    // Set headers so the email appears to come from the user submitting the form
    $headers = "From: $email\r\n";
    $headers .= "Reply-To: $email\r\n";
    $headers .= "X-Mailer: PHP/" . phpversion();

    // Send the email
    if (mail($to, $subject, $body, $headers)) {
        // Success: Redirect back to contact page or show a success message
        echo "<script>alert('Thank you! Your message has been sent.'); window.location.href='contact.php';</script>";
    } else {
        // Failure
        echo "<script>alert('Oops! Something went wrong, and we couldn\'t send your message.'); window.history.back();</script>";
    }
} else {
    // Block direct access to the PHP file
    header("Location: contact.php");
    exit;
}
?>