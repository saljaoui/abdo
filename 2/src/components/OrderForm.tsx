"use client";

import { useLayoutEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { dirhams, PRICE, WHATSAPP } from "@/config";
import { showOrder } from "./Order";

function phoneDigits(value: string) {
  return value
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[^\d+]/g, "");
}

const fields = [
  {
    id: "name",
    label: "السمية الكاملة",
    autoComplete: "name",
    valid: (value: string) => value.length >= 3,
    error: "كتب السمية ديالك",
  },
  {
    id: "phone",
    label: "رقم التيليفون",
    autoComplete: "tel",
    valid: (value: string) => /^(0|\+?212|00212)[5-7]\d{8}$/.test(phoneDigits(value)),
    error: "كتب رقم صحيح، بحال 06XXXXXXXX",
  },
  {
    id: "city",
    label: "المدينة",
    autoComplete: "address-level2",
    valid: (value: string) => value.length >= 2,
    error: "كتب المدينة",
  },
  {
    id: "address",
    label: "العنوان",
    autoComplete: "street-address",
    valid: (value: string) => value.length >= 5,
    error: "كتب العنوان",
  },
] as const;

type Field = (typeof fields)[number]["id"];
type Details = Record<Field, string>;

function orderMessage(details: Details, quantity: number) {
  const lines = [
    "سلام، بغيت نطلب قطّاعة الخضر",
    `السمية: ${details.name.trim()}`,
    `التيليفون: ${phoneDigits(details.phone)}`,
    `المدينة: ${details.city.trim()}`,
    `العنوان: ${details.address.trim()}`,
    `العدد: ${quantity}`,
  ];
  if (PRICE > 0) lines.push(`المجموع: ${dirhams(PRICE * quantity)}`);
  return lines.join("\n");
}

export function OrderForm() {
  const [details, setDetails] = useState<Details>({
    name: "",
    phone: "",
    city: "",
    address: "",
  });
  const [quantity, setQuantity] = useState(1);
  const [invalid, setInvalid] = useState<Field[]>([]);
  const [step, setStep] = useState<"initial" | "review" | "edit">("initial");

  useLayoutEffect(() => {
    if (step !== "initial") showOrder();
  }, [step]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = fields
      .filter(({ id, valid }) => !valid(details[id].trim()))
      .map(({ id }) => id);
    setInvalid(errors);
    if (errors.length) {
      document.getElementById(errors[0])?.focus();
      return;
    }
    setStep("review");
  }

  const message = step === "review" ? orderMessage(details, quantity) : null;
  return (
    <form id="order" className="form-card" aria-label="طلبها دابا" noValidate onSubmit={submit}>
      {message !== null ? (
        <div className="done" id="done" tabIndex={-1}>
          <h2>بقات خطوة وحدة</h2>
          <p id="msgnote">
            {WHATSAPP
              ? "راجع الطلب ديالك، ومن بعد صيفطو لينا فواتساب."
              : "رقم الواتساب مازال ما تزادش فالموقع، الطلب ما تصيفطش."}
          </p>
          <pre id="msg">{message}</pre>
          {WHATSAPP && (
            <a
              className="btn"
              id="wa"
              target="_blank"
              rel="noopener"
              href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`}
            >
              صيفط الطلب فواتساب
            </a>
          )}
          <button
            className="link"
            id="back"
            type="button"
            onClick={() => setStep("edit")}
          >
            بدّل المعلومات
          </button>
        </div>
      ) : (
        <>
          <p className="order-note">
            عمّر المعلومات ديالك، وصيفط لينا الطلب فواتساب. غادي نتواصلو معاك باش
            نأكّدو الطلب.
          </p>
          {fields.map(({ id, label, autoComplete, valid, error }) => {
            const hasError = invalid.includes(id);
            const props = {
              id,
              autoComplete,
              value: details[id],
              "aria-invalid": hasError,
              "aria-describedby": `e-${id}`,
              onChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
                const value = event.target.value;
                setDetails((current) => ({ ...current, [id]: value }));
                if (hasError && valid(value.trim())) {
                  setInvalid((current) => current.filter((field) => field !== id));
                }
              },
            };

            return (
              <label key={id} htmlFor={id}>
                {label}
                {id === "address" ? (
                  <textarea {...props} rows={2} />
                ) : id === "phone" ? (
                  <input {...props} type="tel" inputMode="tel" dir="ltr" />
                ) : (
                  <input {...props} />
                )}
                <span className="err" id={`e-${id}`} role="alert">
                  {hasError && error}
                </span>
              </label>
            );
          })}
          <div className="qty">
            شحال من وحدة؟
            <span>
              <button
                type="button"
                id="plus"
                aria-label="زيد وحدة"
                onClick={() => setQuantity((q) => Math.min(10, q + 1))}
              >
                +
              </button>
              <output id="q">{quantity}</output>
              <button
                type="button"
                id="minus"
                aria-label="نقص وحدة"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                −
              </button>
            </span>
          </div>
          {PRICE > 0 && (
            <div className="sum" id="sum">
              <span>المجموع</span>
              <span id="total">{dirhams(PRICE * quantity)}</span>
            </div>
          )}
          <button className="btn" type="submit">أكّد الطلب</button>
        </>
      )}
    </form>
  );
}
