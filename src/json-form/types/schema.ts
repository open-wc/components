import type { InstanceType, Schema } from '@cfworker/json-schema';

export type JsonSchemaValue = string | number | boolean | null;

/** Only the recursive positions whose JsonForm API differs from cfworker's schema type. */
interface JsonSchemaOverrides {
  title?: string;
  description?: string;
  default?: unknown;
  exclusiveMaximum?: number;
  exclusiveMinimum?: number;
  additionalItems?: boolean | JsonSchema7;
  items?: JsonSchema7 | JsonSchema7[];
  additionalProperties?: boolean | JsonSchema7;
  definitions?: Record<string, JsonSchema7>;
  properties?: Record<string, JsonSchema7>;
  patternProperties?: Record<string, JsonSchema7>;
  dependencies?: Record<string, JsonSchema7 | string[]>;
  enum?: JsonSchemaValue[];
  type?: InstanceType | InstanceType[];
  allOf?: JsonSchema7[];
  anyOf?: JsonSchema7[];
  oneOf?: JsonSchema7[];
  not?: JsonSchema7;
  unit?: string;
  readOnly?: boolean;
  writeOnly?: boolean;
  examples?: unknown[];
  contains?: JsonSchema7;
  propertyNames?: JsonSchema7;
  const?: JsonSchemaValue;
  if?: JsonSchema7;
  then?: JsonSchema7;
  else?: JsonSchema7;
  errorMessage?: unknown;
}

/** JSON Schema Draft 7 as consumed by JsonForm. */
export type JsonSchema7 = Omit<Schema, keyof JsonSchemaOverrides> & JsonSchemaOverrides;

export type RuleEffect = 'SHOW' | 'HIDE' | 'ENABLE' | 'DISABLE';

export interface Rule {
  effect: RuleEffect;
  condition: {
    scope: string;
    schema: JsonSchema7;
  };
}

export interface LabelDescription {
  text?: string;
  show?: boolean;
}

export type AutofillOption =
  | { label: string; value: string; fill?: never }
  | { label: string; fill: Record<string, unknown>; value?: never };

/** Options understood by JsonForm, plus flags for custom renderers. */
export interface UISchemaOptions {
  autofill?: AutofillOption[];
  danger?: boolean;
  fallbackValue?: string;
  /** 'radio' for single choices, 'checkbox' for vertical multiple choices; custom formats are allowed. */
  format?: string;
  formatter?: string;
  formatterScope?: string;
  hidePlus?: boolean;
  hideTrash?: boolean;
  label?: string;
  multi?: boolean;
  newLineToBr?: boolean;
  plain?: boolean;
  rating?: boolean;
  readonly?: boolean;
  renderers?: 'default' | 'clickEditable';
  showCopyButton?: boolean;
  size?: string;
  slider?: boolean;
  tabNames?: string[];
  tagVariant?: string;
  toggle?: boolean;
  type?: 'vertical' | 'horizontal';
  [customRenderer: string]: unknown;
}

export interface BaseUISchemaElement {
  type: string;
  rule?: Rule;
  options?: UISchemaOptions;
}

export interface ControlElement extends BaseUISchemaElement {
  type: 'Control';
  scope: string;
  label?: string | boolean | LabelDescription;
}

export interface LabelElement extends BaseUISchemaElement {
  type: 'Label';
  text?: string;
  scope?: string;
}

export interface SeparatorElement extends BaseUISchemaElement {
  type: 'Separator';
}

export interface ElementListLayout extends BaseUISchemaElement {
  /** A built-in layout name or a key from JsonForm.layouts. */
  type: string;
  elements: UISchemaElement[];
  label?: string;
}

export interface VerticalLayout extends ElementListLayout {
  type: 'VerticalLayout';
}

export interface HorizontalLayout extends ElementListLayout {
  type: 'HorizontalLayout';
}

export interface GroupLayout extends ElementListLayout {
  type: 'GroupLayout';
  label: string;
}

export interface ArrayLayoutElement extends BaseUISchemaElement {
  type: 'ArrayLayout';
  scope: string;
  label?: string;
  elements: UISchemaElement;
}

export interface DetailsLayoutElement extends BaseUISchemaElement {
  type: 'DetailsLayout';
  label: string;
  subLayout: Layout;
}

export type Layout = ElementListLayout | ArrayLayoutElement | DetailsLayoutElement;

export type UISchemaElement = ControlElement | LabelElement | SeparatorElement | Layout;
