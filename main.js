import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PDFDocument } from "pdf-lib";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json()); 

const TEMPLATE_PATH = path.join(__dirname, "template2.pdf");

app.post("/fill", async (req, res) => {
  try {
    const { name, fields } = req.body;

    if (!name || typeof name !== "string") {
      return res.status(400).json({ error: 'Missing "name" (string) in request body' });
    }
    if (!fields || typeof fields !== "object") {
      return res.status(400).json({ error: 'Missing "fields" object in request body' });
    }
    const templateBytes = fs.readFileSync(TEMPLATE_PATH);
    const pdfDoc = await PDFDocument.load(templateBytes);

    const form = pdfDoc.getForm();

    const font = await pdfDoc.embedFont('Helvetica');

    for (const [fieldName, value] of Object.entries(fields)) {
      try {
        const textField = form.getTextField(fieldName);
        textField.setText(String(value ?? ""));
        textField.updateAppearances(font);
      } catch (err) {
        console.warn(`Field "${fieldName}" not found in PDF template.`);
      }
    }

    // form.getFields().forEach(field => {
    //   field.updateAppearances(font);
    // });

    form.flatten();

    const pdfBytes = await pdfDoc.save();

    const outputFile = path.join(__dirname, `${name}.pdf`);
    fs.writeFileSync(outputFile, pdfBytes);

    res.json({ message: `PDF saved as ${name}.pdf`, filename: `${name}.pdf` });
  } catch (err) {
    console.error("Error filling PDF:", err);
    res.status(500).json({ error: "Internal Server Error", details: String(err) });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`PDF fill API running at http://localhost:${PORT}`);
});
