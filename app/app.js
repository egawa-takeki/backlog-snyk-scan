/**
 * ⚠️ INTENTIONALLY VULNERABLE CODE FOR SECURITY TESTING ⚠️
 *
 * This file contains DUMMY/FAKE secrets for demonstration purposes only.
 * These are NOT real API keys and have no actual value.
 * This is a vulnerable demo application for Snyk security scanning tests.
 */

const express = require('express');
const fs = require('fs');
const crypto = require('crypto');
const app = express();

app.use(express.json());

// Hardcoded secrets - Security Misconfiguration (DUMMY VALUES FOR DEMO)
const API_KEY = 'sk_test_DUMMY1234567890abcdefghijklmnop';
const DB_PASSWORD = 'admin123';
const JWT_SECRET = 'supersecretkey';
const AWS_ACCESS_KEY = 'AKIAIOSFODNN7EXAMPLE';
const AWS_SECRET_KEY = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';

// Disable CORS properly (Misconfiguration)
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Credentials', 'true');
  next();
});

// SQL Injection vulnerability
app.get('/user/:id', (req, res) => {
  const userId = req.params.id;
  const query = `SELECT * FROM users WHERE id = ${userId}`;
  res.json({ query: query });
});

// XSS vulnerability
app.get('/search', (req, res) => {
  const searchTerm = req.query.q;
  res.send(`<h1>Search results for: ${searchTerm}</h1>`);
});

// Command Injection vulnerability
app.get('/ping', (req, res) => {
  const { exec } = require('child_process');
  const host = req.query.host;
  exec(`ping -c 1 ${host}`, (error, stdout) => {
    res.send(`<pre>${stdout}</pre>`);
  });
});

// Path Traversal vulnerability
app.get('/download', (req, res) => {
  const filename = req.query.file;
  const filePath = __dirname + '/uploads/' + filename;
  res.sendFile(filePath);
});

// Unsafe Deserialization using eval
app.post('/calculate', (req, res) => {
  const expression = req.body.expr;
  const result = eval(expression); // Extremely dangerous!
  res.json({ result: result });
});

// SSRF (Server-Side Request Forgery)
app.get('/fetch-url', (req, res) => {
  const request = require('request');
  const url = req.query.url;
  request(url, (error, response, body) => {
    if (!error) {
      res.send(body);
    } else {
      res.status(500).send('Error fetching URL');
    }
  });
});

// Weak Cryptography - MD5
app.post('/hash-password', (req, res) => {
  const password = req.body.password;
  const hash = crypto.createHash('md5').update(password).digest('hex');
  res.json({ hash: hash, method: 'MD5' });
});

// Authentication Bypass
app.get('/admin', (req, res) => {
  const isAdmin = req.query.admin;
  if (isAdmin) {
    res.json({
      message: 'Welcome admin!',
      secrets: { API_KEY, DB_PASSWORD, AWS_ACCESS_KEY }
    });
  } else {
    res.status(403).send('Access denied');
  }
});

// ReDoS (Regular Expression Denial of Service)
app.get('/validate-email', (req, res) => {
  const email = req.query.email;
  const emailRegex = /^([a-zA-Z0-9]+)+@[a-zA-Z0-9]+\.[a-zA-Z]+$/;
  const isValid = emailRegex.test(email);
  res.json({ valid: isValid });
});

// HTTP Header Injection
app.get('/set-language', (req, res) => {
  const lang = req.query.lang;
  res.setHeader('Content-Language', lang);
  res.send('Language set to: ' + lang);
});

// XXE (XML External Entity) vulnerability
app.post('/parse-xml', (req, res) => {
  const DOMParser = require('xmldom').DOMParser;
  const xml = req.body.xml;
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  res.json({ parsed: doc.toString() });
});

// Open Redirect
app.get('/redirect', (req, res) => {
  const url = req.query.url;
  res.redirect(url);
});

// Insecure Direct Object Reference (IDOR)
app.get('/user-profile/:userId', (req, res) => {
  const userId = req.params.userId;
  // No authorization check
  res.json({
    userId: userId,
    email: `user${userId}@example.com`,
    ssn: '123-45-6789',
    creditCard: '4532-1234-5678-9010'
  });
});

// NoSQL Injection
app.post('/login', (req, res) => {
  const username = req.body.username;
  const password = req.body.password;
  // Simulated NoSQL query that would be vulnerable
  const query = { username: username, password: password };
  res.json({
    message: 'Login attempt',
    query: query,
    hint: 'Try {"$ne": null} for password'
  });
});

// Prototype Pollution
app.post('/merge-options', (req, res) => {
  const _ = require('lodash');
  const defaultOptions = { theme: 'light', lang: 'en' };
  const userOptions = req.body;
  _.merge(defaultOptions, userOptions);
  res.json(defaultOptions);
});

// Information Disclosure
app.get('/debug', (req, res) => {
  res.json({
    env: process.env,
    secrets: { API_KEY, DB_PASSWORD, JWT_SECRET, AWS_ACCESS_KEY, AWS_SECRET_KEY },
    platform: process.platform,
    version: process.version,
    cwd: process.cwd()
  });
});

// Unvalidated File Upload
app.post('/upload', (req, res) => {
  const filename = req.body.filename;
  const content = req.body.content;
  fs.writeFileSync(`./uploads/${filename}`, content);
  res.json({ message: 'File uploaded', filename: filename });
});

// Mass Assignment vulnerability
app.post('/create-user', (req, res) => {
  const user = {
    username: req.body.username,
    email: req.body.email,
    isAdmin: req.body.isAdmin, // Should not be user-controllable!
    balance: req.body.balance   // Should not be user-controllable!
  };
  res.json({ message: 'User created', user: user });
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
  console.log('WARNING: This server contains INTENTIONAL vulnerabilities for testing!');
});
