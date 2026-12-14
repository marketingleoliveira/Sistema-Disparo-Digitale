type MaskClearButtonProps = {
  onClear: () => void;
  className?: string;
  disabled?: boolean;
};

// Controle padrão das máscaras: retira apenas a camada visual de referência.
export function MaskClearButton({ onClear, className = "text-sm underline", disabled }: MaskClearButtonProps) {
  return <button type="button" className={className} onClick={onClear} disabled={disabled}
    title="Limpar máscara e exibir dados reais">Limpar</button>;
}
