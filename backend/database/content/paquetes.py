"""Ayudas para escribir capturas del visor de paquetes."""


def pkt(no, time, src, dst, proto, length, info, *, sport=None, dport=None, eth_src=None, eth_dst=None,
        layers=None, payload=None, stack=None):
    p = {'no': no, 'time': time, 'src': src, 'dst': dst, 'proto': proto, 'len': length, 'info': info}
    if sport is not None:
        p['sport'] = sport
    if dport is not None:
        p['dport'] = dport
    if eth_src:
        p['ethSrc'] = eth_src
    if eth_dst:
        p['ethDst'] = eth_dst
    if layers:
        p['layers'] = [{'title': t, 'fields': [[k, v] for k, v in f]} for t, f in layers]
    if payload:
        p['payload'] = payload
    if stack:
        p['stack'] = stack
    return p


def tcp_layer(sport, dport, flags, seq='0', ack='0'):
    return ('Transmission Control Protocol', [('Puerto origen', str(sport)), ('Puerto destino', str(dport)),
                                              ('Banderas', flags), ('Seq', seq), ('Ack', ack)])


def ip_layer(src, dst, ttl='64'):
    return ('Internet Protocol v4', [('Origen', src), ('Destino', dst), ('TTL', ttl)])
