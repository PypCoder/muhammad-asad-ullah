"use client";

import { useRef, useState, type FormEvent, type MouseEvent } from "react";
import emailjs from "@emailjs/browser";
import { BorderBeam } from "./BorderBeam";
import Dish from "./Dish";
import FoldSend from "./FoldSend";
import Reveal from "./Reveal";
import { profile } from "@/lib/content";
import Gravity from "./Gravity";

const messages = {
  idle: "",
  sending: "Transmitting.",
  sent: "Signal received. I will get back to you soon.",
  error: "The message did not send. Please try again, or reach me on LinkedIn.",
};

export default function Contact() {
  const [status, setStatus] = useState<keyof typeof messages>("idle");

  const form = useRef<HTMLFormElement>(null);

  async function send() {
    const { service, template, publicKey } = profile.emailjs;
    setStatus("sending");
    try {
      await emailjs.sendForm(service, template, form.current!, { publicKey });
      form.current?.reset();
      setStatus("sent");
    } catch (error) {
      setStatus("error");
      throw error; // the button shows "Try again"
    }
  }

  // empty or malformed fields: point at them and leave the plane on the ground
  const check = (e: MouseEvent) => {
    if (!form.current?.reportValidity()) e.stopPropagation();
  };

  // the Enter key sends through the same button
  const submit = (e: FormEvent) => {
    e.preventDefault();
    form.current?.querySelector<HTMLButtonElement>("button[data-state]")?.click();
  };

  return (
    <section id="contact" className="shell flex flex-col pt-8">
      <div className="grid gap-16 md:grid-cols-2">
        <Reveal>
          <h2 className="h2"><Gravity text="Nothing escapes a black hole. Your message can." /></h2>
          <p className="mt-6 max-w-md leading-relaxed text-muted">
            Open a channel. I am looking for AI and ML engineering roles and interesting projects. Tell me what you are working on.
          </p>
          <Dish sending={status === "sending"} sent={status === "sent"} />
          {profile.email && (
            <a href={`mailto:${profile.email}`} className="mt-6 inline-block border-b border-accent pb-1">{profile.email}</a>
          )}
        </Reveal>
        <Reveal delay={0.15}>
          <form ref={form} onSubmit={submit} className="relative space-y-4 rounded-3xl border border-line bg-surface p-6 sm:p-8">
            {/* two streaks of light in orbit, opposite each other */}
            {/* !m-0: the form's spacing between fields must not shrink this layer */}
            <div aria-hidden="true" className="pointer-events-none absolute -inset-px !m-0 rounded-[inherit]">
              {[0, 50].map((at) => (
                <BorderBeam key={at} initialOffset={at} size={180} duration={10} borderWidth={2} colorFrom="#fff3dd" colorTo="#ff8a2a" />
              ))}
            </div>
            <p className="flex items-center gap-2 text-xs text-muted">
              <span aria-hidden="true" className="size-2 rounded-full bg-accent motion-safe:animate-pulse" />
              Channel open
            </p>
            <input className="field focus:border-accent" name="name" placeholder="Your name" aria-label="Your name" required />
            <input className="field focus:border-accent" name="email" type="email" placeholder="Your email" aria-label="Your email" required />
            <textarea className="field resize-none focus:border-accent" name="message" rows={4} placeholder="Your message" aria-label="Your message" required />
            <button type="submit" tabIndex={-1} aria-hidden="true" className="sr-only">Send</button>
            <div className="mt-4" onClickCapture={check}>
              <FoldSend onSend={send} label="Transmit" pendingLabel="Transmitting" successLabel="Received" background="#ffad5c" color="#06070c" successColor="#06070c" errorColor="#7a1500" />
            </div>
            <p role="status" className="min-h-6 text-sm text-muted">{messages[status]}</p>
          </form>
        </Reveal>
      </div>
      <footer className="mb-12 mt-16 pb-6 flex flex-wrap justify-between gap-4 border-t border-line py-8 text-sm text-muted">
        <p>{profile.name}. End of transmission.</p>
        <ul className="flex gap-6">
          {profile.links.map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noreferrer" className="hover:text-accent">{l.label}</a>
            </li>
          ))}
        </ul>
      </footer>
    </section>
  );
}
