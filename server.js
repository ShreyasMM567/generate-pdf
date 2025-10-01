import { PDFDocument } from "pdf-lib";

const TEMPLATE_URL = "https://your-domain.com/template2.pdf";

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    try {
      const { name, fields } = await request.json();

      if (!name || typeof name !== "string") {
        return new Response(JSON.stringify({ error: 'Missing "name" (string) in request body' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      if (!fields || typeof fields !== "object") {
        return new Response(JSON.stringify({ error: 'Missing "fields" object in request body' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      const templateResponse = await fetch(TEMPLATE_URL);
      if (!templateResponse.ok) {
        throw new Error(`Failed to fetch template PDF: ${templateResponse.status}`);
      }
      const templateBytes = await templateResponse.arrayBuffer();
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
      
      return new Response(pdfBytes, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${name}.pdf"`,
          'Access-Control-Allow-Origin': '*',
        },
      });

    } catch (err) {
      console.error("Error filling PDF:", err);
      return new Response(JSON.stringify({ 
        error: "Internal Server Error", 
        details: String(err) 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  },
};