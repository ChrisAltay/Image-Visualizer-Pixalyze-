<?php
$DB_HOST = "imc.kean.edu";
$DB_USER = "paredchr";        
$DB_PASS = "1189919"; 
$DB_NAME = "2025F_paredchr";

function db_connect() {
  global $DB_HOST,$DB_USER,$DB_PASS,$DB_NAME;
  $mysqli = new mysqli($DB_HOST,$DB_USER,$DB_PASS,$DB_NAME);
  if ($mysqli->connect_errno) {
    http_response_code(500);
    die("DB connect error: ".$mysqli->connect_error);
  }
  // optional: strict mode/utf8
  $mysqli->set_charset("utf8mb4");
  return $mysqli;
}
