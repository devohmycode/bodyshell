# Text field

Material's TextField with its label, a placeholder (hintText), a hint (helperText), an error (errorText) and a disabled state, outlined by the theme's inputDecorationTheme.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/text-field.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 473:

```dart
// The label, the placeholder (shown while the field is empty) and a hint under the field.
TextField(
  decoration: InputDecoration(
    labelText: l10n.galleryName,
    hintText: l10n.galleryNameHint,
    helperText: l10n.galleryNameHelp,
  ),
),
const SizedBox(height: 16),
// An error replaces the hint, in the colour of danger.
TextField(
  controller: _email,
  keyboardType: TextInputType.emailAddress,
  onChanged: (_) => setState(() {}),
  decoration: InputDecoration(
    labelText: l10n.galleryEmail,
    errorText: email.isEmpty || email.contains('@') ? null : l10n.galleryEmailError,
  ),
),
const SizedBox(height: 16),
TextField(
  obscureText: !_passwordShown,
  autocorrect: false,
  enableSuggestions: false,
  decoration: InputDecoration(
    labelText: l10n.galleryPassword,
    suffixIcon: IconButton(
      icon: Icon(_passwordShown ? Icons.visibility_off_outlined : Icons.visibility_outlined),
      tooltip: _passwordShown ? l10n.galleryPasswordHide : l10n.galleryPasswordShow,
      onPressed: () => setState(() => _passwordShown = !_passwordShown),
    ),
  ),
),
const SizedBox(height: 16),
TextField(
  controller: _projectId,
  enabled: false,
  decoration: InputDecoration(labelText: l10n.galleryProjectId),
),
```
