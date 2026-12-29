'use client';

const FIELDS = [
  { key: 'height', label: 'Height', min: 140, max: 210, view: 'full' },
  { key: 'chest', label: 'Chest', min: 60, max: 140, view: 'chest' },
  { key: 'bust', label: 'Bust', min: 60, max: 150, view: 'chest', femaleOnly: true },
  { key: 'waist', label: 'Waist', min: 50, max: 130, view: 'waist' },
  { key: 'hip', label: 'Hip', min: 60, max: 140, view: 'hip' },
  { key: 'shoulder', label: 'Shoulder width', min: 30, max: 55, view: 'shoulder' },
];

export default function MeasurementForm({ profile, gender, onChange, onFocusView }) {
  const fields = FIELDS.filter((field) => !field.femaleOnly || gender === 'female');
  return (
    <div className="space-y-4">
      {fields.map((field) => (
        <div key={field.key}>
          <div className="flex justify-between items-baseline mb-1">
            <label htmlFor={field.key} className="font-body text-sm text-canvas/85">{field.label}</label>
            <span className="font-mono text-sm text-gold">{profile[field.key]} cm</span>
          </div>
          <input
            id={field.key}
            type="range"
            min={field.min}
            max={field.max}
            value={profile[field.key]}
            onFocus={() => onFocusView(field.view)}
            onPointerDown={() => onFocusView(field.view)}
            onChange={(e) => onChange(field.key, Number(e.target.value))}
            className="w-full accent-gold focus-ring"
          />
        </div>
      ))}
    </div>
  );
}
