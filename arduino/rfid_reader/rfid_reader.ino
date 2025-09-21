/*
 * 
 * This sketch reads RFID tags using an MFRC522 reader and prints the UID to the serial port.
 * It also displays "Access Granted" or "Access Denied" on a 16x2 I2C LCD.
 * 
 * Circuit:
 * MFRC522      Arduino Uno      I2C LCD
 * Reader       R3               Module
 * *****************************************
 * RST/Reset    9                GND to GND
 * SDA(SS)      10               VCC to 5V
 * MOSI         11               SDA to A4
 * MISO         12               SCL to A5
 * SCK          13
 * GND          GND
 * 3.3V         3.3V
 * 
 * Libraries:
 * - MFRC522 by GithubCommunity (https://github.com/pu2clr/MFRC522)
 * - LiquidCrystal_I2C by Frank de Brabander (https://github.com/fdebrabander/Arduino-LiquidCrystal-I2C-library)
 * 
 * In the Arduino IDE, go to Sketch > Include Library > Manage Libraries...
 * and install "MFRC522" and "LiquidCrystal_I2C".
 */
#include <SPI.h>
#include <MFRC522.h>
#include <LiquidCrystal_I2C.h>

#define RST_PIN 9
#define SS_PIN 10

MFRC522 mfrc522(SS_PIN, RST_PIN);
LiquidCrystal_I2C lcd(0x27, 16, 2); // Address 0x27 for 16 chars and 2 line display

// List of authorized UIDs
const char* authorizedUIDs[] = {
  "4A F3 11 8B", // Forklift
  "B3 4C 89 A1", // 3D Printer
  "D7 6E 2A 9F", // Forklift
  "E1 9A 3B 7C", // 3D Printer
  "53 23 02 56"  // 3D Printer
};
const int numAuthorizedUIDs = sizeof(authorizedUIDs) / sizeof(authorizedUIDs[0]);

void setup() {
  Serial.begin(9600); // Initialize serial communication
  while (!Serial);      // Wait for the serial port to connect
  SPI.begin();          // Initialize SPI bus
  mfrc522.PCD_Init();   // Initialize MFRC522
  lcd.init();           // Initialize the lcd
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("System Ready");
  delay(1000);
  lcd.clear();
  lcd.print("Scan RFID Tag...");
  Serial.println("System Online"); // Signal to the web app
}

void loop() {
  // Look for new cards
  if (!mfrc522.PICC_IsNewCardPresent() || !mfrc522.PICC_ReadCardSerial()) {
    delay(50);
    return;
  }

  // Get the UID of the card
  String uidString = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    uidString += (mfrc522.uid.uidByte[i] < 0x10 ? " 0" : " ");
    uidString += String(mfrc522.uid.uidByte[i], HEX);
  }
  uidString.toUpperCase();
  uidString = uidString.substring(1); // Remove leading space

  // Send UID to serial port for the web app
  Serial.println(uidString);

  // Check if UID is authorized
  bool isAuthorized = false;
  for (int i = 0; i < numAuthorizedUIDs; i++) {
    if (uidString.equals(authorizedUIDs[i])) {
      isAuthorized = true;
      break;
    }
  }

  // Display status on LCD
  lcd.clear();
  lcd.setCursor(0, 0);
  if (isAuthorized) {
    lcd.print("Access Granted");
  } else {
    lcd.print("Access Denied");
  }
  lcd.setCursor(0,1);
  lcd.print(uidString);

  // Halt PICC
  mfrc522.PICC_HaltA();
  // Stop encryption on PCD
  mfrc522.PCD_StopCrypto1();

  delay(2000); // Wait a bit before next scan
  lcd.clear();
  lcd.print("Scan RFID Tag...");
}
