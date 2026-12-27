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
    HtmlElementView.fromTagName(
      tagName: 'iframe',
      onElementCreated: (element) {
        final frame = element as web.HTMLIFrameElement;
        frame.title = 'Diện Chẩn';
        frame.addEventListener(
          'dienchan-action',
          ((web.Event event) {
            final action = (event as web.CustomEvent).detail;
            if (action != null && action.isA<JSString>()) {
              onAction((action as JSString).toDart);
            }
          }).toJS,
        );
        frame.style.border = '0';
        frame.onLoad.listen((_) {
          frame.contentWindow?.postMessage(
            {'type': 'startLibrary', 'config': jsonDecode(config)}.jsify(),
            web.window.location.origin.toJS,
          );
        });
        frame.src = 'assets/assets/models/library.html';
      },
    );
