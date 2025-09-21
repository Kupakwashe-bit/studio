/*
 * MFRC522 - RFID Reader with I2C LCD
 *
 * This sketch reads RFID tags using an MFRC522 module, sends the UID over the serial port,
 * and displays access status on an I2C LCD.
 *
 * MFRC522 Pinout:
 * MFRC522      Arduino Uno
 * -------------------------
 * RST/Reset    9
 * SDA/SS       10
 * MOSI         11
 * MISO         12
 * SCK          13
 * GND          GND
 * 3.3V         3.3V
 * 
 * I2C LCD Pinout:
 * LCD          Arduino Uno
 * -------------------------
 * GND          GND
 * VCC          5V
 * SDA          A4
 * SCL          A5
 */

#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

#define RST_PIN 9
#define SS_PIN 10

MFRC522 mfrc522(SS_PIN, RST_PIN);
LiquidCrystal_I2C lcd(0x27, 16, 2); // Set the LCD address to 0x27 for a 16 chars and 2 line display

// These are the known UIDs from the web application
String knownUids[] = {"4A F3 11 8B", "B3 4C 89 A1", "D7 6E 2A 9F", "E1 9A 3B 7C"};
int numKnownUids = sizeof(knownUids) / sizeof(knownUids[0]);

void setup() {
  Serial.begin(9600);
  while (!Serial) {
    ; // wait for serial port to connect.
  }
  SPI.begin();
  mfrc522.PCD_Init();

  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("System Online");
  Serial.println("System Online");
}

void loop() {
  // Look for new cards
  if (!mfrc522.PICC_IsNewCardPresent() || !mfrc522.PICC_ReadCardSerial()) {
    delay(50);
    return;
  }

  // Read UID
  String uidString = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    uidString += (mfrc522.uid.uidByte[i] < 0x10 ? " 0" : " ");
    uidString += String(mfrc522.uid.uidByte[i], HEX);
  }
  uidString.toUpperCase();
  uidString.trim();

  // Send UID over serial
  Serial.println(uidString);

  // Check if UID is known
  bool isKnown = false;
  for (int i = 0; i < numKnownUids; i++) {
    if (uidString.equals(knownUids[i])) {
      isKnown = true;
      break;
    }
  }

  // Display message on LCD
  lcd.clear();
  lcd.setCursor(0, 0);
  if (isKnown) {
    lcd.print("Access Granted");
  } else {
    lcd.print("Access Denied");
  }
  
  lcd.setCursor(0,1);
  lcd.print(uidString);

  delay(2000); // Display message for 2 seconds
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("System Online");


  // Halt PICC
  mfrc522.PICC_HaltA();
  // Stop encryption on PCD
  mfrc522.PCD_StopCrypto1();
}