"""Buildzy server SDK v1.0.0 — Python 3.10+, standard library only."""
import base64
import hashlib
import hmac
import json
import re
import secrets
import time
from urllib.parse import urlencode
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError

ORIGINS = {"dev":"https://storeengine-dev-web.pages.dev","qa":"https://storeengine-qa-web.pages.dev","production":"https://storeenginepk.pages.dev"}

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

class BuildzyError(Exception):
    def __init__(self, status, request_id=None):
        super().__init__(f"Buildzy request failed ({status})")
        self.status = status
        self.request_id = request_id

def create_pkce():
    verifier = secrets.token_urlsafe(48)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    return {"verifier":verifier,"challenge":challenge}

def _request(url, method="GET", token=None, body=None, opener=None):
    headers = {"Accept":"application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    payload = None
    if body is not None:
        headers["Content-Type"] = "application/json"
        payload = json.dumps(body,separators=(",",":")).encode()
    try:
        with (opener or build_opener(NoRedirect())).open(Request(url,data=payload,headers=headers,method=method),timeout=15) as response:
            return json.load(response)
    except HTTPError as exc:
        status, request_id = exc.code, exc.headers.get("X-Request-Id")
        exc.close()
        raise BuildzyError(status,request_id) from None

def authorization_url(client_id,redirect_uri,scopes,state,challenge,environment="dev"):
    return ORIGINS[environment]+"/admin.html?"+urlencode({"developer_auth":"1","client_id":client_id,"redirect_uri":redirect_uri,"scope":" ".join(scopes),"state":state,"response_type":"code","code_challenge":challenge,"code_challenge_method":"S256"})+"#/admin#developerCenter"

def exchange_code(client_id,code,verifier,environment="dev",opener=None,redirect_uri=None):
    return _request(ORIGINS[environment]+"/api/developer/token","POST",body={"grant_type":"authorization_code","client_id":client_id,"code":code,"code_verifier":verifier,**({"redirect_uri":redirect_uri} if redirect_uri else {})},opener=opener)

def refresh_token(client_id,token,environment="dev",opener=None):
    return _request(ORIGINS[environment]+"/api/developer/token","POST",body={"grant_type":"refresh_token","client_id":client_id,"refresh_token":token},opener=opener)

def sandbox(operation,body=None,environment="dev",opener=None):
    return _request(ORIGINS[environment]+"/api/developer/sandbox","POST",body={**(body or {}),"operation":operation},opener=opener)

def _id(value):
    if type(value) is not int or not 1 <= value <= 9007199254740991:
        raise ValueError("Invalid resource ID.")
    return str(value)

class BuildzyClient:
    def __init__(self, token, environment="dev", opener=None):
        self._base = ORIGINS[environment]+"/api/v1"
        if not isinstance(token,str) or not re.fullmatch(r"(?:bz|bza)_"+environment+r"_[a-f0-9]{64}",token):
            raise ValueError("Invalid environment API token.")
        self._token = token
        self._opener = opener
    def _call(self,path,method="GET",body=None):
        return _request(self._base+path,method,self._token,body,self._opener)
    def store(self): return self._call("/store")
    def list_products(self,**params): return self._call("/products?"+urlencode(params))
    def product(self,product_id): return self._call("/products/"+_id(product_id))
    def create_product(self,body): return self._call("/products","POST",body)
    def update_product(self,product_id,body): return self._call("/products/"+_id(product_id),"PATCH",body)
    def list_inventory(self,**params): return self._call("/inventory?"+urlencode(params))
    def inventory(self,product_id): return self._call("/inventory/"+_id(product_id))
    def update_inventory(self,product_id,body): return self._call("/inventory/"+_id(product_id),"PATCH",body)
    def list_orders(self,**params): return self._call("/orders?"+urlencode(params))
    def order(self,order_id): return self._call("/orders/"+_id(order_id))
    def quote_order(self,body): return self._call("/orders/quote","POST",body)
    def create_order(self,body): return self._call("/orders","POST",body)
    def update_order(self,order_id,body): return self._call("/orders/"+_id(order_id),"PATCH",body)
    def list_customers(self,**params): return self._call("/customers?"+urlencode(params))

def verify_webhook(secret,timestamp,signature,raw_body,now=None,tolerance=300):
    if not isinstance(secret,str) or not isinstance(timestamp,str) or not re.fullmatch(r"[0-9]{1,12}",timestamp) or not isinstance(signature,str) or not re.fullmatch(r"v1=[a-f0-9]{64}",signature):
        return False
    now = int(time.time()) if now is None else now
    if type(now) is not int or type(tolerance) is not int or tolerance < 0 or abs(now-int(timestamp)) > tolerance:
        return False
    if isinstance(raw_body,str): raw_body = raw_body.encode()
    if not isinstance(raw_body,bytes): return False
    expected = "v1="+hmac.new(secret.encode(),timestamp.encode()+b"."+raw_body,hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected,signature)
