'use client';

const FIELDS = [
  { key: 'height', label: 'Height', min: 140, max: 210, unit: 'cm' },
  { key: 'chest', label: 'Chest', min: 60, max: 140, unit: 'cm' },
  // EDIT HERE: shown only for female profiles — see femaleOnly below.
  { key: 'bust', label: 'Bust', min: 60, max: 150, unit: 'cm', femaleOnly: true },
  { key: 'waist', label: 'Waist', min: 50, max: 130, unit: 'cm' },
  { key: 'hip', label: 'Hip', min: 60, max: 140, unit: 'cm' },
  { key: 'shoulder', label: 'Shoulder width', min: 30, max: 55, unit: 'cm' },
];

export default function MeasurementForm({ profile, gender, onChange }) {
  const fields = FIELDS.filter((field) => !field.femaleOnly || gender === 'female');
  return (
    <div className="space-y-5">
      {fields.map((field) => (
        <div key={field.key}>
          <div className="flex justify-between items-baseline mb-1">
            <label htmlFor={field.key} className="font-body text-sm text-ink/80">
              {field.label}
            </label>
            <span className="font-mono text-sm text-indigo">
              {profile[field.key]} {field.unit}
            </span>
          </div>
          <input
            id={field.key}
            type="range"
            min={field.min}
            max={field.max}
            value={profile[field.key]}
            onChange={(e) => onChange(field.key, Number(e.target.value))}
            className="w-full accent-gold focus-ring"
          />
        </div>
      ))}
    </div>
  );
}
