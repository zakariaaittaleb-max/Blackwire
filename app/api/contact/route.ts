import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { contactConfig } from '@/config/contact';

const escapeHtml = (s: string) =>
  String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { name, email, subjectType, customSubject, message } = data;

    if (!name || !email || !subjectType || !message) {
      return NextResponse.json(
        { error: 'Tous les champs obligatoires doivent être remplis.' },
        { status: 400 }
      );
    }

    const finalSubject = String(subjectType === 'Autre (Préciser)' && customSubject 
      ? customSubject 
      : subjectType).replace(/[\r\n]+/g, ' ').slice(0, 150);
    const e = { name: escapeHtml(name), email: escapeHtml(email), subject: escapeHtml(finalSubject), message: escapeHtml(message) };

    const transporter = nodemailer.createTransport(contactConfig.smtp);

    const mailOptions = {
      from: `"Formulaire Contact Blackwire" <${contactConfig.smtp.auth.user}>`,
      replyTo: email,
      to: contactConfig.receiverEmail,
      subject: `${contactConfig.subjectPrefix} ${finalSubject}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #EFBF04;">Nouvelle demande de contact (Website)</h2>
          <p><strong>Nom :</strong> ${e.name}</p>
          <p><strong>Email :</strong> ${e.email}</p>
          <p><strong>Sujet :</strong> ${e.subject}</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <h3>Message :</h3>
          <p style="white-space: pre-wrap; background-color: #f9f9f9; padding: 15px; border-radius: 5px; font-size: 14px; line-height: 1.5;">${e.message}</p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Erreur d'envoi d'email:", error);
    return NextResponse.json(
      { error: "Une erreur est survenue lors de l'envoi." },
      { status: 500 }
    );
  }
}