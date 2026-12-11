import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';

import '../l10n/app_localizations.dart';
import '../theme/app_theme.dart';
import '../widgets/app_page.dart';
import '../widgets/confirm_dialog.dart';
import '../widgets/empty_state.dart';
import '../widgets/focus_tooltip.dart';
import '../widgets/inline_alert.dart';
import '../widgets/keyboard_selection.dart';
import '../widgets/scrolling_table.dart';
import '../widgets/toast.dart';

/// The choices of the radio buttons.
enum SyncChoice { always, wifi, never }

/// The choices of the segmented button.
enum DensityChoice { compact, comfortable, spacious }

enum _Kind { photos, videos, documents }

enum _MenuAction { rename, duplicate, pin, move }

enum _FileKind { image, document, video }

/// The files of the table, their sizes in kilobytes.
const List<({String name, _FileKind kind, int size})> _files = [
  (name: 'budget.xlsx', kind: _FileKind.document, size: 48),
  (name: 'holiday.jpg', kind: _FileKind.image, size: 2310),
  (name: 'intro.mp4', kind: _FileKind.video, size: 18200),
  (name: 'logo.png', kind: _FileKind.image, size: 96),
  (name: 'notes.txt', kind: _FileKind.document, size: 3),
  (name: 'report.pdf', kind: _FileKind.document, size: 412),
  (name: 'roadmap.md', kind: _FileKind.document, size: 12),
  (name: 'screen.png', kind: _FileKind.image, size: 640),
  (name: 'teaser.mov', kind: _FileKind.video, size: 9640),
  (name: 'team.jpg', kind: _FileKind.image, size: 1875),
];

/// The Components page: the base components of the template (docs/gui-components.md in the bodyshell repository),
/// Material's own widgets in the theme of the app, each one live and usable with the keyboard as with the mouse.
/// Handy while building; leave the `gallery` module out before shipping.
class ComponentsPage extends StatefulWidget {
  const ComponentsPage({super.key});

  @override
  State<ComponentsPage> createState() => _ComponentsPageState();
}

class _ComponentsPageState extends State<ComponentsPage> with TickerProviderStateMixin {
  late final AnimationController _copy;
  late final TabController _tabs;
  final MenuController _priorityMenu = MenuController();
  final TextEditingController _email = TextEditingController(text: 'atlas.example.com');
  final TextEditingController _projectId = TextEditingController(text: 'BS-0042');
  final TextEditingController _notes = TextEditingController();
  Timer? _preparing;
  Timer? _refreshing;
  bool _refreshed = false;
  String? _lastAction;
  bool _favourite = false;
  bool _pinned = false;
  bool _remember = true;
  bool _news = true;
  bool _tips = false;
  bool _notifications = false;
  SyncChoice _sync = SyncChoice.wifi;
  DensityChoice _density = DensityChoice.comfortable;
  final Set<_Kind> _kinds = {_Kind.photos};
  double _volume = 40;
  bool _passwordShown = false;
  String _priority = 'normal';
  DateTime? _dueDate;
  int _folder = 0;
  int? _openedFolder;
  int _sortColumn = 0;
  bool _sortAscending = true;
  String? _file;
  String? _projectName;
  bool? _deleted;

  @override
  void initState() {
    super.initState();
    // The progress bar rests at 60 %; "Start" prepares for a second, then runs it from 0 to 100 %.
    _copy = AnimationController(vsync: this, duration: const Duration(milliseconds: 1500), value: 0.6);
    _tabs = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _copy.dispose();
    _tabs.dispose();
    _email.dispose();
    _projectId.dispose();
    _notes.dispose();
    _preparing?.cancel();
    _refreshing?.cancel();
    super.dispose();
  }

  void _did(String action) => setState(() => _lastAction = action);

  bool get _onMac => defaultTargetPlatform == TargetPlatform.macOS || defaultTargetPlatform == TargetPlatform.iOS;

  void _menu(_MenuAction action, AppLocalizations l10n) {
    switch (action) {
      case _MenuAction.rename:
        _did(l10n.galleryMenuRename);
      case _MenuAction.duplicate:
        _did(l10n.galleryMenuDuplicate);
      case _MenuAction.pin:
        setState(() => _pinned = !_pinned);
      case _MenuAction.move:
        _did(l10n.galleryMenuMove);
    }
  }

  Future<void> _pickDate() async {
    final today = DateUtils.dateOnly(DateTime.now());
    final picked = await showDatePicker(
      context: context,
      initialDate: _dueDate ?? today,
      firstDate: DateTime(today.year - 1),
      lastDate: DateTime(today.year + 5, 12, 31),
    );
    if (picked != null && mounted) setState(() => _dueDate = picked);
  }

  Future<void> _rename() async {
    final l10n = AppLocalizations.of(context);
    final name = await showDialog<String>(
      context: context,
      builder: (context) => _RenameDialog(name: _projectName ?? l10n.galleryNameHint),
    );
    if (name != null && name.trim().isNotEmpty && mounted) setState(() => _projectName = name.trim());
  }

  Future<void> _confirmDelete() async {
    final l10n = AppLocalizations.of(context);
    final confirmed = await showConfirmDialog(
      context,
      title: l10n.galleryDialogTitle,
      message: l10n.galleryDialogText,
      confirmLabel: l10n.galleryDialogConfirm,
      destructive: true,
    );
    if (mounted) setState(() => _deleted = confirmed);
  }

  void _startCopy() {
    setState(() {
      _preparing = Timer(const Duration(seconds: 1), () {
        if (!mounted) return;
        setState(() => _preparing = null);
        _copy.forward(from: 0);
      });
    });
  }

  void _refresh() {
    setState(() {
      _refreshed = false;
      _refreshing = Timer(const Duration(seconds: 2), () {
        if (!mounted) return;
        setState(() {
          _refreshing = null;
          _refreshed = true;
        });
      });
    });
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return CallbackShortcuts(
      // The shortcuts the menu of the Buttons section shows.
      bindings: {
        SingleActivator(LogicalKeyboardKey.keyR, control: !_onMac, meta: _onMac): () =>
            _menu(_MenuAction.rename, l10n),
        SingleActivator(LogicalKeyboardKey.keyD, control: !_onMac, meta: _onMac): () =>
            _menu(_MenuAction.duplicate, l10n),
      },
      child: AppPage(
        title: l10n.navComponents,
        lead: l10n.galleryLead,
        children: [
          _buttons(context, l10n),
          _choices(context, l10n),
          _fields(context, l10n),
          _tabsSection(context, l10n),
          _list(context, l10n),
          _table(context, l10n),
          _dialogs(context, l10n),
          _progress(context, l10n),
          _messages(context, l10n),
          _empty(context, l10n),
          _layout(context, l10n),
        ],
      ),
    );
  }

  Widget _buttons(BuildContext context, AppLocalizations l10n) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    String shortcut(String key) => _onMac ? '⌘$key' : 'Ctrl+$key';
    PopupMenuItem<_MenuAction> item(_MenuAction value, IconData icon, String label, {String? keys}) {
      return PopupMenuItem(
        value: value,
        enabled: value != _MenuAction.move,
        child: Row(
          children: [
            Icon(icon),
            const SizedBox(width: 12),
            Expanded(child: Text(label)),
            if (keys != null) ...[
              const SizedBox(width: 24),
              Text(keys, style: theme.textTheme.bodyMedium?.copyWith(color: scheme.onSurfaceVariant)),
            ],
          ],
        ),
      );
    }

    return Section(
      title: l10n.galleryButtons,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // @bodyshell-example button
          Wrap(
            spacing: 12,
            runSpacing: 12,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              // Primary, secondary, quiet and danger, then Material's other looks.
              FilledButton(onPressed: () => _did(l10n.galleryFilled), child: Text(l10n.galleryFilled)),
              FilledButton.tonal(onPressed: () => _did(l10n.galleryTonal), child: Text(l10n.galleryTonal)),
              TextButton(onPressed: () => _did(l10n.galleryText), child: Text(l10n.galleryText)),
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: scheme.error, foregroundColor: scheme.onError),
                onPressed: () => _did(l10n.galleryDanger),
                child: Text(l10n.galleryDanger),
              ),
              OutlinedButton(onPressed: () => _did(l10n.galleryOutlined), child: Text(l10n.galleryOutlined)),
              ElevatedButton(onPressed: () => _did(l10n.galleryElevated), child: Text(l10n.galleryElevated)),
              FilledButton.icon(
                onPressed: () => _did(l10n.galleryAdd),
                icon: const Icon(Icons.add),
                label: Text(l10n.galleryAdd),
              ),
              FilledButton(onPressed: null, child: Text(l10n.galleryDisabled)),
              // An icon alone says what it is in its tooltip, which is also its accessible name.
              IconButton(
                isSelected: _favourite,
                icon: const Icon(Icons.favorite_border),
                selectedIcon: const Icon(Icons.favorite),
                tooltip: l10n.galleryFavourite,
                onPressed: () => setState(() => _favourite = !_favourite),
              ),
            ],
          ),
          // @bodyshell-example-end
          const SizedBox(height: 12),
          Wrap(
            spacing: 12,
            runSpacing: 12,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              // @bodyshell-example dropdown-menu
              // A menu in a route of its own, so that the arrow keys stay in it. From the button of a MenuAnchor in
              // a page that scrolls, the Down arrow goes to the next control of the page instead of the menu.
              PopupMenuButton<_MenuAction>(
                icon: const Icon(Icons.more_vert),
                tooltip: l10n.galleryMore,
                onSelected: (action) => _menu(action, l10n),
                itemBuilder: (context) => [
                  item(_MenuAction.rename, Icons.edit_outlined, l10n.galleryMenuRename, keys: shortcut('R')),
                  item(_MenuAction.duplicate, Icons.copy_outlined, l10n.galleryMenuDuplicate, keys: shortcut('D')),
                  const PopupMenuDivider(),
                  CheckedPopupMenuItem(value: _MenuAction.pin, checked: _pinned, child: Text(l10n.galleryMenuPin)),
                  // Disabled: shown, skipped by the arrows, not chosen by a click.
                  item(_MenuAction.move, Icons.drive_file_move_outlined, l10n.galleryMenuMove),
                ],
              ),
              // @bodyshell-example-end
              // @bodyshell-example tooltip
              FocusTooltip(
                message: l10n.galleryTooltipText,
                child: OutlinedButton.icon(
                  onPressed: () => _did(l10n.galleryTooltipButton),
                  icon: const Icon(Icons.save_outlined),
                  label: Text(l10n.galleryTooltipButton),
                ),
              ),
              // @bodyshell-example-end
            ],
          ),
          const SizedBox(height: 12),
          Text(
            _lastAction == null ? l10n.galleryNoAction : l10n.galleryLastAction(_lastAction!),
            style: theme.textTheme.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
          ),
        ],
      ),
    );
  }

  Widget _choices(BuildContext context, AppLocalizations l10n) {
    final theme = Theme.of(context);
    void setVolume(double value) => setState(() => _volume = value.clamp(0, 100));
    return Section(
      title: l10n.galleryChoices,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // @bodyshell-example checkbox
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            controlAffinity: ListTileControlAffinity.leading,
            value: _remember,
            onChanged: (value) => setState(() => _remember = value ?? false),
            title: Text(l10n.galleryCheck),
          ),
          // A box that stands for the boxes under it is mixed while only some of them are on.
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            controlAffinity: ListTileControlAffinity.leading,
            tristate: true,
            value: _news && _tips ? true : (_news || _tips ? null : false),
            onChanged: (_) => setState(() => _news = _tips = !(_news && _tips)),
            title: Text(l10n.galleryCheckAll),
          ),
          Padding(
            padding: const EdgeInsetsDirectional.only(start: 32),
            child: Column(
              children: [
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                  value: _news,
                  onChanged: (value) => setState(() => _news = value ?? false),
                  title: Text(l10n.galleryCheckNews),
                ),
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                  value: _tips,
                  onChanged: (value) => setState(() => _tips = value ?? false),
                  title: Text(l10n.galleryCheckTips),
                ),
              ],
            ),
          ),
          // @bodyshell-example-end
          // @bodyshell-example switch
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            value: _notifications,
            onChanged: (value) => setState(() => _notifications = value),
            title: Text(l10n.gallerySwitch),
          ),
          // @bodyshell-example-end
          const Divider(height: 24),
          // @bodyshell-example radio-group
          Text(l10n.gallerySync, style: theme.textTheme.titleSmall),
          // The group is one tab stop; the arrows move the choice.
          RadioGroup<SyncChoice>(
            groupValue: _sync,
            onChanged: (value) => setState(() => _sync = value ?? _sync),
            child: Column(
              children: [
                RadioListTile<SyncChoice>(
                  contentPadding: EdgeInsets.zero,
                  value: SyncChoice.always,
                  title: Text(l10n.gallerySyncAlways),
                ),
                RadioListTile<SyncChoice>(
                  contentPadding: EdgeInsets.zero,
                  value: SyncChoice.wifi,
                  title: Text(l10n.gallerySyncWifi),
                ),
                RadioListTile<SyncChoice>(
                  contentPadding: EdgeInsets.zero,
                  value: SyncChoice.never,
                  title: Text(l10n.gallerySyncNever),
                ),
              ],
            ),
          ),
          // @bodyshell-example-end
          const Divider(height: 24),
          Text(l10n.galleryDensity, style: theme.textTheme.titleSmall),
          const SizedBox(height: 8),
          SegmentedButton<DensityChoice>(
            segments: [
              ButtonSegment(value: DensityChoice.compact, label: Text(l10n.galleryDensityCompact)),
              ButtonSegment(value: DensityChoice.comfortable, label: Text(l10n.galleryDensityComfortable)),
              ButtonSegment(value: DensityChoice.spacious, label: Text(l10n.galleryDensitySpacious)),
            ],
            selected: {_density},
            onSelectionChanged: (selection) => setState(() => _density = selection.first),
          ),
          const SizedBox(height: 20),
          Text(l10n.galleryKinds, style: theme.textTheme.titleSmall),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final (kind, label) in [
                (_Kind.photos, l10n.galleryKindPhotos),
                (_Kind.videos, l10n.galleryKindVideos),
                (_Kind.documents, l10n.galleryKindDocuments),
              ])
                FilterChip(
                  label: Text(label),
                  selected: _kinds.contains(kind),
                  onSelected: (selected) {
                    setState(() => selected ? _kinds.add(kind) : _kinds.remove(kind));
                  },
                ),
            ],
          ),
          const SizedBox(height: 20),
          // @bodyshell-example slider
          Row(
            children: [
              Text(l10n.galleryVolume, style: theme.textTheme.titleSmall),
              Expanded(
                // Material's slider takes the arrows; Home, End, Page Up and Page Down come from here.
                child: CallbackShortcuts(
                  bindings: {
                    const SingleActivator(LogicalKeyboardKey.home): () => setVolume(0),
                    const SingleActivator(LogicalKeyboardKey.end): () => setVolume(100),
                    const SingleActivator(LogicalKeyboardKey.pageUp): () => setVolume(_volume + 25),
                    const SingleActivator(LogicalKeyboardKey.pageDown): () => setVolume(_volume - 25),
                  },
                  child: Slider(
                    value: _volume,
                    max: 100,
                    divisions: 20,
                    label: '${_volume.round()}',
                    onChanged: setVolume,
                  ),
                ),
              ),
              SizedBox(width: 32, child: Text('${_volume.round()}', textAlign: TextAlign.end)),
            ],
          ),
          // @bodyshell-example-end
        ],
      ),
    );
  }

  Widget _fields(BuildContext context, AppLocalizations l10n) {
    final dueDate = _dueDate;
    final email = _email.text;
    return Section(
      title: l10n.galleryFields,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // @bodyshell-example text-field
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
          // @bodyshell-example-end
          const SizedBox(height: 16),
          // @bodyshell-example textarea
          // Three lines, growing with the text up to six, then scrolling.
          TextField(
            controller: _notes,
            minLines: 3,
            maxLines: 6,
            keyboardType: TextInputType.multiline,
            maxLength: 200,
            maxLengthEnforcement: MaxLengthEnforcement.none,
            onChanged: (_) => setState(() {}),
            decoration: InputDecoration(
              labelText: l10n.galleryNotes,
              hintText: l10n.galleryNotesHint,
              helperText: l10n.galleryNotesHelp,
              alignLabelWithHint: true,
              errorText: _notes.text.characters.length > 200 ? l10n.galleryNotesTooLong : null,
            ),
          ),
          // @bodyshell-example-end
          const SizedBox(height: 16),
          // @bodyshell-example select
          // Enter opens the list as Material has it; Space and Alt+Down open it too.
          CallbackShortcuts(
            bindings: {
              const SingleActivator(LogicalKeyboardKey.space): _priorityMenu.open,
              const SingleActivator(LogicalKeyboardKey.arrowDown, alt: true): _priorityMenu.open,
            },
            child: DropdownMenu<String>(
              // A new language brings new labels: the menu starts again with them.
              key: ValueKey(l10n.localeName),
              menuController: _priorityMenu,
              // A list to choose from, not a field to type in: Enter opens it, the arrows move, Enter chooses,
              // Escape closes it and keeps the choice.
              selectOnly: true,
              requestFocusOnTap: true,
              width: 220,
              label: Text(l10n.galleryPriority),
              initialSelection: _priority,
              onSelected: (value) => setState(() => _priority = value ?? _priority),
              dropdownMenuEntries: [
                DropdownMenuEntry(value: 'low', label: l10n.galleryPriorityLow),
                DropdownMenuEntry(value: 'normal', label: l10n.galleryPriorityNormal),
                DropdownMenuEntry(value: 'high', label: l10n.galleryPriorityHigh),
              ],
            ),
          ),
          // @bodyshell-example-end
          const SizedBox(height: 16),
          Wrap(
            spacing: 16,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              OutlinedButton.icon(
                onPressed: _pickDate,
                icon: const Icon(Icons.event_outlined),
                label: Text(l10n.galleryDatePick),
              ),
              Text(
                dueDate == null ? l10n.galleryDateNone : MaterialLocalizations.of(context).formatMediumDate(dueDate),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _tabsSection(BuildContext context, AppLocalizations l10n) {
    final scheme = Theme.of(context).colorScheme;
    final tabs = [
      (l10n.galleryTabOverview, l10n.galleryTabOverviewText),
      (l10n.galleryTabActivity, l10n.galleryTabActivityText),
      (l10n.galleryTabSettings, l10n.galleryTabSettingsText),
    ];
    return Section(
      title: l10n.galleryTabs,
      child: ListenableBuilder(
        listenable: _tabs,
        builder: (context, _) => Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // @bodyshell-example tabs
            // One tab stop for the row; the arrows, Home and End go from tab to tab (keyboard_selection.dart).
            // Page Up and Page Down are left to the page, which scrolls.
            KeyboardSelection(
              axis: Axis.horizontal,
              pageSize: null,
              count: tabs.length,
              selected: _tabs.index,
              onSelected: _tabs.animateTo,
              builder: (context, focused) => TabBar(
                controller: _tabs,
                tabs: [for (final (label, _) in tabs) Tab(text: label)],
                // While the keyboard is on the row, a ring goes round the selected tab.
                indicator: focused
                    ? ShapeDecoration(
                        shape: RoundedRectangleBorder(
                          side: BorderSide(color: scheme.primary, width: 2),
                          borderRadius: BorderRadius.circular(8),
                        ),
                      )
                    : null,
                indicatorSize: focused ? TabBarIndicatorSize.tab : null,
              ),
            ),
            Padding(padding: const EdgeInsets.all(16), child: Text(tabs[_tabs.index].$2)),
            // @bodyshell-example-end
          ],
        ),
      ),
    );
  }

  Widget _list(BuildContext context, AppLocalizations l10n) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final folders = [
      (Icons.inbox_outlined, l10n.galleryListInbox),
      (Icons.drafts_outlined, l10n.galleryListDrafts),
      (Icons.send_outlined, l10n.galleryListSent),
      (Icons.archive_outlined, l10n.galleryListArchive),
    ];
    final opened = _openedFolder;
    void open(int index) {
      setState(() {
        _folder = index;
        _openedFolder = index;
      });
    }

    return Section(
      title: l10n.galleryList,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // @bodyshell-example list keyboard-selection
          // One tab stop for the list: the arrows, Home, End and the first letters select, Enter opens
          // (keyboard_selection.dart). A click selects, a double click opens.
          KeyboardSelection(
            count: folders.length,
            selected: _folder,
            onSelected: (index) => setState(() => _folder = index),
            onOpen: open,
            labelOf: (index) => folders[index].$2,
            builder: (context, focused) => Column(
              children: [
                for (final (index, (icon, label)) in folders.indexed)
                  GestureDetector(
                    onDoubleTap: () => open(index),
                    child: ListTile(
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                        side: focused && _folder == index
                            ? BorderSide(color: scheme.primary, width: 2)
                            : BorderSide.none,
                      ),
                      leading: Icon(icon),
                      title: Text(label),
                      selectedColor: scheme.onSecondaryContainer,
                      selectedTileColor: scheme.secondaryContainer,
                      selected: _folder == index,
                      onTap: () => setState(() => _folder = index),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Text(
            opened == null ? l10n.galleryListHint : l10n.galleryListOpened(folders[opened].$2),
            style: theme.textTheme.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
          ),
          // @bodyshell-example-end
        ],
      ),
    );
  }

  Widget _table(BuildContext context, AppLocalizations l10n) {
    final number = NumberFormat.decimalPattern(l10n.localeName);
    String kindOf(_FileKind kind) => switch (kind) {
      _FileKind.image => l10n.galleryTableImage,
      _FileKind.document => l10n.galleryTableDocument,
      _FileKind.video => l10n.galleryTableVideo,
    };
    final files = [..._files]
      ..sort((a, b) {
        final order = switch (_sortColumn) {
          1 => kindOf(a.kind).compareTo(kindOf(b.kind)),
          2 => a.size.compareTo(b.size),
          _ => a.name.compareTo(b.name),
        };
        return _sortAscending ? order : -order;
      });
    final selected = files.indexWhere((file) => file.name == _file);
    return Section(
      title: l10n.galleryTable,
      // @bodyshell-example table
      // The header stays while the rows scroll; a click on a header sorts, a click or the arrows select a row
      // (scrolling_table.dart).
      child: ScrollingTable(
        columns: [
          ScrollingTableColumn(label: l10n.galleryTableName, flex: 3),
          ScrollingTableColumn(label: l10n.galleryTableKind, flex: 2),
          ScrollingTableColumn(label: l10n.galleryTableSize, flex: 2, numeric: true),
        ],
        rows: [
          for (final file in files) [file.name, kindOf(file.kind), number.format(file.size)],
        ],
        sortColumn: _sortColumn,
        sortAscending: _sortAscending,
        onSort: (column, ascending) {
          setState(() {
            _sortColumn = column;
            _sortAscending = ascending;
          });
        },
        selected: selected < 0 ? null : selected,
        onSelected: (index) => setState(() => _file = files[index].name),
      ),
      // @bodyshell-example-end
    );
  }

  Widget _dialogs(BuildContext context, AppLocalizations l10n) {
    final deleted = _deleted;
    return Section(
      title: l10n.galleryDialog,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // @bodyshell-example dialog
          // Flutter's dialog keeps the focus inside while it is open, closes with Escape and gives the focus back
          // to the button that opened it. The dialog itself is _RenameDialog, below.
          Wrap(
            spacing: 16,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              OutlinedButton(onPressed: _rename, child: Text(l10n.galleryRenameOpen)),
              Text(l10n.galleryProjectNow(_projectName ?? l10n.galleryNameHint)),
            ],
          ),
          // @bodyshell-example-end
          const SizedBox(height: 16),
          // @bodyshell-example confirm-dialog
          Wrap(
            spacing: 16,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              FilledButton.tonal(onPressed: _confirmDelete, child: Text(l10n.galleryDialogOpen)),
              if (deleted != null) Text(deleted ? l10n.galleryDialogDeleted : l10n.galleryDialogKept),
            ],
          ),
          // @bodyshell-example-end
        ],
      ),
    );
  }

  Widget _progress(BuildContext context, AppLocalizations l10n) {
    final percent = NumberFormat.percentPattern(l10n.localeName);
    final preparing = _preparing != null;
    final refreshing = _refreshing != null;
    return Section(
      title: l10n.galleryStatus,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // @bodyshell-example progress-bar
          AnimatedBuilder(
            animation: _copy,
            builder: (context, _) {
              final value = percent.format(_copy.value);
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(child: Text(preparing ? l10n.galleryPreparing : l10n.galleryProgress)),
                      if (!preparing) Text(value),
                    ],
                  ),
                  const SizedBox(height: 8),
                  // Without a value, the bar says that the total is not known yet.
                  LinearProgressIndicator(
                    value: preparing ? null : _copy.value,
                    semanticsLabel: preparing ? l10n.galleryPreparing : l10n.galleryProgress,
                  ),
                  const SizedBox(height: 16),
                  FilledButton.tonal(
                    onPressed: preparing || _copy.isAnimating ? null : _startCopy,
                    child: Text(l10n.galleryProgressStart),
                  ),
                ],
              );
            },
          ),
          // @bodyshell-example-end
          const Divider(height: 32),
          // @bodyshell-example spinner
          Wrap(
            spacing: 16,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              FilledButton.tonal(onPressed: refreshing ? null : _refresh, child: Text(l10n.galleryRefresh)),
              if (refreshing)
                SizedBox.square(
                  dimension: 24,
                  child: CircularProgressIndicator(
                    strokeWidth: 3,
                    // Where the system asks for less motion, the spinner holds still.
                    value: MediaQuery.disableAnimationsOf(context) ? 0.75 : null,
                    semanticsLabel: l10n.galleryRefreshing,
                  ),
                )
              else if (_refreshed)
                Text(l10n.galleryRefreshed),
            ],
          ),
          // @bodyshell-example-end
        ],
      ),
    );
  }

  Widget _messages(BuildContext context, AppLocalizations l10n) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final status = theme.extension<StatusColors>()!;
    void retry() => showToast(context, message: l10n.galleryLastAction(l10n.galleryRetry));
    return Section(
      title: l10n.galleryMessages,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(l10n.galleryToasts, style: theme.textTheme.titleSmall),
          const SizedBox(height: 8),
          // @bodyshell-example toast
          Wrap(
            spacing: 12,
            runSpacing: 8,
            children: [
              OutlinedButton(
                onPressed: () => showToast(context, message: l10n.galleryToastInfo),
                child: Text(l10n.galleryLookInfo),
              ),
              OutlinedButton(
                onPressed: () => showToast(context, kind: ToastKind.success, message: l10n.galleryStatusSavedText),
                child: Text(l10n.galleryLookSuccess),
              ),
              OutlinedButton(
                onPressed: () => showToast(context, kind: ToastKind.warning, message: l10n.galleryStatusDiskText),
                child: Text(l10n.galleryLookWarning),
              ),
              OutlinedButton(
                onPressed: () => showToast(
                  context,
                  kind: ToastKind.error,
                  message: l10n.galleryStatusFailedText,
                  actionLabel: l10n.galleryRetry,
                  onAction: retry,
                ),
                child: Text(l10n.galleryLookError),
              ),
            ],
          ),
          // @bodyshell-example-end
          const Divider(height: 32),
          Text(l10n.galleryAlerts, style: theme.textTheme.titleSmall),
          const SizedBox(height: 8),
          // @bodyshell-example alert
          InlineAlert(kind: AlertKind.info, title: l10n.galleryAlertInfo, text: l10n.galleryAlertInfoText),
          const SizedBox(height: 8),
          InlineAlert(kind: AlertKind.success, title: l10n.galleryStatusSaved, text: l10n.galleryStatusSavedText),
          const SizedBox(height: 8),
          InlineAlert(kind: AlertKind.warning, title: l10n.galleryStatusDisk, text: l10n.galleryStatusDiskText),
          const SizedBox(height: 8),
          InlineAlert(
            kind: AlertKind.error,
            title: l10n.galleryStatusFailed,
            text: l10n.galleryStatusFailedText,
            action: TextButton(onPressed: retry, child: Text(l10n.galleryRetry)),
          ),
          // @bodyshell-example-end
          const Divider(height: 32),
          Text(l10n.galleryBadges, style: theme.textTheme.titleSmall),
          const SizedBox(height: 12),
          // @bodyshell-example badge
          Wrap(
            spacing: 16,
            runSpacing: 12,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Badge(
                label: const Text('3'),
                child: Icon(Icons.notifications_outlined, semanticLabel: l10n.gallerySwitch),
              ),
              for (final (label, background, foreground) in [
                (l10n.galleryLookNeutral, scheme.secondaryContainer, scheme.onSecondaryContainer),
                (l10n.galleryLookAccent, scheme.primary, scheme.onPrimary),
                (l10n.galleryLookSuccess, status.success, scheme.surface),
                (l10n.galleryLookWarning, status.warning, scheme.surface),
                (l10n.galleryLookDanger, scheme.error, scheme.onError),
              ])
                Badge(
                  label: Text(label),
                  backgroundColor: background,
                  textColor: foreground,
                  largeSize: 20,
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                ),
            ],
          ),
          // @bodyshell-example-end
        ],
      ),
    );
  }

  Widget _empty(BuildContext context, AppLocalizations l10n) {
    return Section(
      title: l10n.galleryEmpty,
      // @bodyshell-example empty-state
      child: EmptyState(
        icon: Icons.folder_open_outlined,
        title: l10n.galleryEmptyTitle,
        text: l10n.galleryEmptyText,
        action: FilledButton.tonal(
          onPressed: () => showToast(context, message: l10n.galleryLastAction(l10n.galleryEmptyAction)),
          child: Text(l10n.galleryEmptyAction),
        ),
      ),
      // @bodyshell-example-end
    );
  }

  Widget _layout(BuildContext context, AppLocalizations l10n) {
    final theme = Theme.of(context);
    return Section(
      title: l10n.galleryLayout,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // @bodyshell-example card
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Semantics(header: true, child: Text(l10n.galleryCardTitle, style: theme.textTheme.titleMedium)),
                  const SizedBox(height: 8),
                  Text(l10n.galleryCardText),
                  const SizedBox(height: 12),
                  OverflowBar(
                    alignment: MainAxisAlignment.end,
                    spacing: 8,
                    children: [
                      TextButton(onPressed: () => _did(l10n.galleryCardLater), child: Text(l10n.galleryCardLater)),
                      FilledButton.tonal(
                        onPressed: () => _did(l10n.galleryCardOpen),
                        child: Text(l10n.galleryCardOpen),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          // @bodyshell-example-end
          const SizedBox(height: 16),
          // @bodyshell-example separator
          Wrap(
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text(l10n.gallerySeparatorFiles),
              const SizedBox(height: 24, child: VerticalDivider(width: 32)),
              Text(l10n.gallerySeparatorShared),
              const SizedBox(height: 24, child: VerticalDivider(width: 32)),
              Text(l10n.gallerySeparatorTrash),
            ],
          ),
          const Divider(height: 32),
          // @bodyshell-example-end
          // @bodyshell-example collapsible
          // Material's tile opens and closes with a click, Enter or Space, and tells assistive technology whether
          // it is open.
          ExpansionTile(
            tilePadding: EdgeInsets.zero,
            shape: const Border(),
            collapsedShape: const Border(),
            expandedCrossAxisAlignment: CrossAxisAlignment.start,
            childrenPadding: const EdgeInsets.only(bottom: 8),
            title: Text(l10n.galleryAdvanced),
            children: [Text(l10n.galleryAdvancedText)],
          ),
          // @bodyshell-example-end
        ],
      ),
    );
  }
}

// @bodyshell-example dialog
/// A dialog with a title, a field and two actions. It answers the name typed, or null when it is cancelled.
class _RenameDialog extends StatefulWidget {
  const _RenameDialog({required this.name});

  final String name;

  @override
  State<_RenameDialog> createState() => _RenameDialogState();
}

class _RenameDialogState extends State<_RenameDialog> {
  late final TextEditingController _name = TextEditingController(text: widget.name);

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return AlertDialog(
      title: Text(l10n.galleryRenameTitle),
      content: SizedBox(
        width: 360,
        child: TextField(
          controller: _name,
          autofocus: true,
          decoration: InputDecoration(labelText: l10n.galleryName),
          onSubmitted: (value) => Navigator.of(context).pop(value),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(MaterialLocalizations.of(context).cancelButtonLabel),
        ),
        FilledButton(onPressed: () => Navigator.of(context).pop(_name.text), child: Text(l10n.galleryMenuRename)),
      ],
    );
  }
}
// @bodyshell-example-end
