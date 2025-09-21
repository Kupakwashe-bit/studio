/*
 * This sketch reads RFID tags using an MFRC522 module and sends the UID
 * over the serial port to the web application.
 *
 * Connections for Arduino Uno:
 * MFRC522      Arduino Uno
 * **************************
 * SDA (SS)     Pin 10
 * SCK          Pin 13
 * MOSI         Pin 11
 * MISO         Pin 12
 * IRQ          Not connected
 * GND          GND
 * RST          Pin 9
 * 3.3V         3.3V
 */

#include <SPI.h>
#include <MFRC522.h>

#define SS_PIN 10
#define RST_PIN 9

MFRC522 mfrc522(SS_PIN, RST_PIN); // Create MFRC522 instance

void setup() {
  Serial.begin(9600); // Initialize serial communications with the PC
  while (!Serial);    // Do nothing if no serial port is opened

  SPI.begin();      // Init SPI bus
  mfrc522.PCD_Init(); // Init MFRC522 card

  Serial.println("System Online"); // Signal to the web app that the system is ready
}

void loop() {
  // Look for new cards
  if ( ! mfrc522.PICC_IsNewCardPresent()) {
    return;
  }

  // Select one of the cards
  if ( ! mfrc522.PICC_ReadCardSerial()) {
    return;
  }

  // Dump the UID to the serial port
  String uidString = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    uidString += (mfrc522.uid.uidByte[i] < 0x10 ? " 0" : " ");
    uidString += String(mfrc522.uid.uidByte[i], HEX);
  }
  uidString.toUpperCase();
  uidString.trim(); // Remove leading space

  Serial.println(uidString);

  // Halt PICC
  mfrc522.PICC_HaltA();

  // Stop encryption on PCD
  mfrc522.PCD_StopCrypto1();

  // Give the reader a short break to avoid spamming
  delay(1000);
}
