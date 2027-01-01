import type { Metadata } from "next";
import ContactForm from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact | Gurbani Arth Milaan",
};

export default function ContactPage() {
  return <ContactForm />;
}
