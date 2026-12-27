import 'dart:convert';
import 'dart:js_interop';
import 'package:flutter/material.dart';
import 'package:web/web.dart' as web;

const lookupAvailable = true;
Widget lookupViewer(String data) => _Viewer(data);

class _Viewer extends StatefulWidget {
  const _Viewer(this.data);
  final String data;
  @override
  State<_Viewer> createState() => _ViewerState();
}

class _ViewerState extends State<_Viewer> {
  web.HTMLIFrameElement? frame;
  String get url =>
      'assets/assets/models/lookup.html#${Uri.encodeComponent(widget.data)}';
  @override
  void didUpdateWidget(_Viewer oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.data != widget.data) frame?.src = url;
  }

  @override
  Widget build(BuildContext context) => HtmlElementView.fromTagName(
    tagName: 'iframe',
    onElementCreated: (element) {
      frame = element as web.HTMLIFrameElement;
      frame!
        ..title = 'Diện Chẩn 3D'
        ..style.border = '0'
        ..src = url;
    },
  );
}

Widget libraryViewer(String config, ValueChanged<String> onAction) =>
    _LibraryFrame(config, onAction);

class _LibraryFrame extends StatefulWidget {
  const _LibraryFrame(this.config, this.onAction);
  final String config;
  final ValueChanged<String> onAction;
  @override
  State<_LibraryFrame> createState() => _LibraryFrameState();
}

class _LibraryFrameState extends State<_LibraryFrame> {
  web.HTMLIFrameElement? _frame;

  // An iframe can receive touches through Flutter's modal barrier on web.
  bool _active = true;
  void _syncInput() {
    final frame = _frame;
    if (frame == null || !mounted) return;
    final active = _active;
    frame.style.pointerEvents = active ? 'auto' : 'none';
    frame.inert = !active;
    if (!active) frame.blur();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _active = ModalRoute.isCurrentOf(context) == true;
    _syncInput();
  }

  @override
  Widget build(BuildContext context) => HtmlElementView.fromTagName(
    tagName: 'iframe',
    onElementCreated: (element) {
      if (!mounted) return;
      final frame = element as web.HTMLIFrameElement;
      _frame = frame;
      _syncInput();
      frame.title = 'Diện Chẩn';
      frame.addEventListener(
        'dienchan-action',
        ((web.Event event) {
          final action = (event as web.CustomEvent).detail;
          if (action != null && action.isA<JSString>()) {
            if (mounted && !frame.inert) {
              widget.onAction((action as JSString).toDart);
            }
          }
        }).toJS,
      );
      frame.style.border = '0';
      frame.onLoad.listen((_) {
        if (!mounted) return;
        frame.contentWindow?.postMessage(
          {'type': 'startLibrary', 'config': jsonDecode(widget.config)}.jsify(),
          web.window.location.origin.toJS,
        );
      });
      frame.src = 'assets/assets/models/library.html';
    },
  );
}
