import 'dart:async';
import 'app_locale.dart';
import 'dart:convert';
import 'dart:js_interop';
import 'package:flutter/foundation.dart' show kDebugMode;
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

web.HTMLIFrameElement? _homeFrame;

void returnToFeatureHome() {
  _homeFrame?.dispatchEvent(web.Event('dienchan-home'));
}

class _LibraryFrameState extends State<_LibraryFrame> {
  web.HTMLIFrameElement? _frame;
  Timer? _timeout;
  bool _active = true, _visible = true, _ready = false, _failed = false;
  int _attempt = 0;

  void _syncInput() {
    final frame = _frame;
    if (frame == null) return;
    final active = _active && _visible && _ready;
    frame.style.pointerEvents = active ? 'auto' : 'none';
    frame.style.visibility = _visible && _ready ? 'visible' : 'hidden';
    frame.inert = !active;
    if (!active) frame.blur();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _active = ModalRoute.isCurrentOf(context) == true;
    _visible = TickerMode.valuesOf(context).enabled;
    _syncInput();
  }

  @override
  void dispose() {
    _timeout?.cancel();
    if (identical(_homeFrame, _frame)) _homeFrame = null;
    _frame = null;
    super.dispose();
  }

  void _attach(Object element) {
    if (!mounted) return;
    final frame = element as web.HTMLIFrameElement;
    _frame = frame;
    final config = jsonDecode(widget.config);
    if (config['section'] == 'nha') _homeFrame = frame;
    _syncInput();
    frame.title = tr('Diện Chẩn', 'Dien Chan');
    frame.style.border = '0';
    frame.addEventListener(
      'dienchan-action',
      ((web.Event event) {
        if (frame != _frame || frame.inert) return;
        final action = (event as web.CustomEvent).detail;
        if (action != null && action.isA<JSString>()) {
          widget.onAction((action as JSString).toDart);
        }
      }).toJS,
    );
    frame.addEventListener(
      'dienchan-ready',
      ((web.Event event) {
        if (frame != _frame) return;
        _timeout?.cancel();
        setState(() {
          _ready = true;
          _failed = false;
        });
        _syncInput();
      }).toJS,
    );
    frame.onLoad.listen((_) {
      if (frame != _frame) return;
      frame.contentWindow?.postMessage(
        {'type': 'startLibrary', 'config': config}.jsify(),
        web.window.location.origin.toJS,
      );
    });
    _timeout = Timer(const Duration(seconds: 12), () {
      if (mounted && !_ready) setState(() => _failed = true);
    });
    // Flutter's debug server falls back to the app shell for directory URLs.
    frame.src = config['language'] == 'en' ? 'interactive/en.html' : kDebugMode ? 'interactive/index.html' : 'interactive/';
  }

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.expand,
    children: [
      HtmlElementView.fromTagName(
        key: ValueKey(_attempt),
        tagName: 'iframe',
        onElementCreated: _attach,
      ),
      if (!_ready)
        ColoredBox(
          color: const Color(0xFF073F3B),
          child: Center(
            child: _failed
                ? FilledButton(
                    onPressed: () => setState(() {
                      _failed = false;
                      _attempt++;
                      _frame = null;
                    }),
                    child: Text(tr('Tải lại nội dung', 'Reload content')),
                  )
                : Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      CircularProgressIndicator(color: Color(0xFFFFC24B)),
                      SizedBox(height: 16),
                      Text(
                        tr('Đang tải Diện Chẩn…', 'Loading Dien Chan…'),
                        style: TextStyle(color: Colors.white),
                      ),
                    ],
                  ),
          ),
        ),
    ],
  );
}
