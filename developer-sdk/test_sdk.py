import unittest
import hashlib
import hmac
import json
import io
from buildzy import BuildzyClient, create_pkce, exchange_code, sandbox, verify_webhook, refresh_token, authorization_url

class MockOpener:
    def __init__(self): self.calls=[]
    def open(self,req,timeout):
        self.calls.append(req)
        return io.BytesIO(b'{"ok":true}')

class SDKTests(unittest.TestCase):
    def test_sdk(self):
        p=create_pkce()
        self.assertEqual(len(p["challenge"]),43)
        op=MockOpener()
        exchange_code("id","code",p["verifier"],opener=op)
        self.assertTrue(op.calls[0].full_url.endswith("/api/developer/token"))
        self.assertEqual(json.loads(op.calls[0].data)["code_verifier"],p["verifier"])
        token="bza_dev_"+"a"*64
        c=BuildzyClient(token,opener=op)
        c.list_products(limit=20)
        self.assertEqual(op.calls[1].get_header("Authorization"),"Bearer "+token)
        c.update_inventory(5,{"version":1,"stock":4})
        self.assertEqual(op.calls[2].get_method(),"PATCH")
        with self.assertRaises(ValueError): BuildzyClient(token,"qa")
        with self.assertRaises(ValueError): c.product("https://evil.test")
        sandbox("products",opener=op)
        self.assertIsNone(op.calls[3].get_header("Authorization"))
    def test_refresh(self):
        op=MockOpener()
        refresh_token("id","secret",opener=op)
        self.assertEqual(json.loads(op.calls[0].data)["grant_type"],"refresh_token")
        self.assertIsNone(op.calls[0].get_header("Authorization"))
    def test_browser_authorization(self):
        from urllib.parse import urlparse, parse_qs
        callback="https://receiver.example.com/callback"
        url=urlparse(authorization_url("id",callback,["products.read"],"s"*32,"c"*43))
        self.assertEqual(url.netloc,"storeengine-dev-web.pages.dev")
        self.assertEqual(parse_qs(url.query)["redirect_uri"],[callback])
        op=MockOpener()
        exchange_code("id","code","verifier",opener=op,redirect_uri=callback)
        self.assertEqual(json.loads(op.calls[0].data)["redirect_uri"],callback)
    def test_webhook(self):
        sig="v1="+hmac.new(b"secret",b"1000."+b'{"id":1}',hashlib.sha256).hexdigest()
        self.assertTrue(verify_webhook("secret","1000",sig,b'{"id":1}',now=1000))
        self.assertFalse(verify_webhook("secret","1000",sig,b'{"id":1}',now=1301))
        self.assertFalse(verify_webhook("secret","1000",sig,b'{}',now=1000))

if __name__=="__main__": unittest.main()
