"use client";

import { ImagePlus, Loader2, Sparkles, UploadCloud, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { useToast } from "@/components/ui/Toast";
import { Button, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { formatNumber, titleCase } from "@/lib/utils";
import { aiService, requestService } from "@/services";
import type { ClassificationResult, WasteCondition } from "@/types";

const CONDITIONS: WasteCondition[] = ["fresh", "slightly_spoiled", "spoiled", "rotten", "mixed"];

export default function NewRequestPage() {
  const router = useRouter();
  const { toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  const [classification, setClassification] = useState<ClassificationResult | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [classifying, setClassifying] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [vegetableType, setVegetableType] = useState("");
  const [estimatedWeight, setEstimatedWeight] = useState("");
  const [condition, setCondition] = useState<WasteCondition>("slightly_spoiled");
  const [notes, setNotes] = useState("");

  const handleFile = async (file: File) => {
    setPreview(URL.createObjectURL(file));
    setClassifying(true);
    try {
      const result = await aiService.classify(file);
      setClassification(result);
      setVegetableType(result.predicted_category);
      if (result.predicted_condition && CONDITIONS.includes(result.predicted_condition as WasteCondition)) {
        setCondition(result.predicted_condition as WasteCondition);
      }
      toast(
        result.is_demo
          ? "Demo classification applied — please confirm the details."
          : "Image classified successfully.",
        "info",
      );
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Classification failed", "error");
      setClassification(null);
    } finally {
      setClassifying(false);
    }
  };

  const resetImage = () => {
    setClassification(null);
    setPreview(null);
    if (fileInput.current) fileInput.current.value = "";
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!vegetableType.trim()) {
      toast("Vegetable type is required", "error");
      return;
    }
    const weight = Number(estimatedWeight);
    if (!weight || weight <= 0) {
      toast("Enter a valid estimated weight", "error");
      return;
    }
    setSubmitting(true);
    try {
      await requestService.create({
        vegetable_type: vegetableType.trim(),
        estimated_weight: weight,
        condition,
        notes: notes || undefined,
        image_url: classification?.image_reference || undefined,
        ai_classification: classification?.predicted_category,
        ai_condition: classification?.predicted_condition,
        ai_confidence: classification?.confidence,
        ai_is_demo: classification?.is_demo ?? false,
      });
      toast("Waste request submitted for verification.", "success");
      router.push("/distributor/requests");
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Could not submit request", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">New Waste Request</h1>
      <p className="mt-1 text-sm text-muted">Provide details about the vegetable waste.</p>

      <form onSubmit={onSubmit} className="mt-6 space-y-6">
        <Card>
          <CardHeader title="Photo & AI classification" subtitle="A clear photo of the vegetables improves the suggestion" />
          <div className="grid gap-5 p-5 lg:grid-cols-2">
            <div>
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
              {preview ? (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="Selected waste" className="h-56 w-full rounded-xl object-cover" />
                  <button
                    type="button"
                    onClick={resetImage}
                    className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-ink shadow"
                    aria-label="Remove image"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex h-56 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 text-muted transition-colors hover:border-primary hover:text-primary"
                >
                  <ImagePlus className="h-8 w-8" />
                  <span className="text-sm font-medium">Upload Image</span>
                  <span className="text-xs">(or drag &amp; drop)</span>
                </button>
              )}
              {classifying && (
                <p className="mt-2 flex items-center gap-2 text-xs text-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Classifying image...
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-100 bg-surface2 p-4">
              {classification ? (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-ink">AI suggestion</span>
                    {classification.is_demo && (
                      <span className="badge bg-amber-100 text-amber-800">Demo</span>
                    )}
                  </div>
                  <p className="text-muted">
                    Category:{" "}
                    <span className="font-medium text-ink">
                      {titleCase(classification.predicted_category)}
                    </span>
                  </p>
                  {classification.predicted_condition && (
                    <p className="text-muted">
                      Condition:{" "}
                      <span className="font-medium text-ink">
                        {titleCase(classification.predicted_condition)}
                      </span>
                    </p>
                  )}
                  <p className="text-muted">
                    Confidence:{" "}
                    <span className="font-medium text-ink">
                      {formatNumber(classification.confidence * 100, 0)}%
                    </span>
                  </p>
                  <p className="pt-1 text-xs text-muted">
                    You can correct the vegetable type below before submitting.
                  </p>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted">
                  <UploadCloud className="h-6 w-6" />
                  <p className="text-sm">Upload a photo to see an AI suggestion.</p>
                  <p className="text-xs">
                    Classification runs in demo mode until a trained model is installed.
                  </p>
                </div>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Waste details" />
          <div className="grid gap-5 p-5 sm:grid-cols-3">
            <Field label="Vegetable Type" required>
              <Input
                value={vegetableType}
                onChange={(e) => setVegetableType(e.target.value)}
                placeholder="Select Type"
              />
            </Field>
            <Field label="Estimated Quantity" required>
              <div className="relative">
                <Input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={estimatedWeight}
                  onChange={(e) => setEstimatedWeight(e.target.value)}
                  placeholder="In Kg"
                  className="pr-10"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">Kg</span>
              </div>
            </Field>
            <Field label="Condition" required>
              <Select value={condition} onChange={(e) => setCondition(e.target.value as WasteCondition)}>
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {titleCase(c)}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="sm:col-span-3">
              <Field label="Notes" hint="Optional — anything the driver should know">
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Left of the stall entrance, morning pickup preferred"
                />
              </Field>
            </div>
          </div>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Submit Request →
          </Button>
        </div>
      </form>
    </div>
  );
}
