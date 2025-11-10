<?php
header("Content-Type: text/plain");
require_once "dbconfig.php";

$need = ["file_name","x","y","R","G","B","T"];
foreach ($need as $k) {
  if (!isset($_POST[$k]) || $_POST[$k]==="") {
    http_response_code(400);
    echo "Missing field: $k";
    exit;
  }
}

$mysqli = db_connect();

$stmt = $mysqli->prepare(
  "INSERT INTO viz_shapes (file_name,x,y,R,G,B,T) VALUES (?,?,?,?,?,?,?)"
);
if (!$stmt) {
  http_response_code(500);
  echo "Prepare failed: ".$mysqli->error;
  exit;
}

$file = $_POST["file_name"];
$x = intval($_POST["x"]);
$y = intval($_POST["y"]);
$R = floatval($_POST["R"]);
$G = floatval($_POST["G"]);
$B = floatval($_POST["B"]);
$T = floatval($_POST["T"]);     


$stmt->bind_param("siidddd", $file,$x,$y,$R,$G,$B,$T);

if (!$stmt->execute()) {
  http_response_code(500);
  echo "Insert failed: ".$stmt->error;
} else {
  echo "Saved! id=".$stmt->insert_id;
}
$stmt->close();
$mysqli->close();
