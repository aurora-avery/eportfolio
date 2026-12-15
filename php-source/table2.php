<?php
// Sanitize and limit input
$rows  = substr(filter_input(INPUT_GET, 'rows', FILTER_SANITIZE_NUMBER_INT), 0, 3);
$cols  = substr(filter_input(INPUT_GET, 'cols', FILTER_SANITIZE_NUMBER_INT), 0, 3);
$color = substr(filter_input(INPUT_GET, 'color', FILTER_SANITIZE_STRING), 0, 7);

// Validate numbers
if (!is_numeric($rows) || $rows < 1) { $rows = 1; }
if (!is_numeric($cols) || $cols < 1) { $cols = 1; }

$rows = intval($rows);
$cols = intval($cols);

// Validate hex color (# followed by 3 or 6 hex chars)
if (!preg_match('/^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/', $color)) {
    $color = "#dddddd"; // default fallback
}
?>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Your Generated Table</title>

    <style>
        .alt {
            background-color: <?php echo htmlspecialchars($color); ?>;
        }
        table {
            border-collapse: collapse;
        }
        td {
            border: 1px solid #444;
            padding: 8px;
        }
    </style>
</head>
<body>

<h2>Generated Table (<?php echo $rows; ?> rows × <?php echo $cols; ?> columns)</h2>

<table>
    <?php
    for ($r = 1; $r <= $rows; $r++) {
        $class = ($r % 2 == 0) ? 'class="alt"' : '';
        echo "<tr $class>";
        for ($c = 1; $c <= $cols; $c++) {
            echo "<td>Row $r, Col $c</td>";
        }
        echo "</tr>";
    }
    ?>
</table>

</body>
</html>

