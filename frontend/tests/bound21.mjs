import assert from 'node:assert/strict';import {setup} from '../../cloudflare/qa1113Fixture.mjs';
try{


        const { buildChannelFeed } = await import(
            "../../checkout-service/channelFeed.mjs"
        );

        const baseProduct = {
            id: 14301,
            name: "Boundary Product",
            description: "QA14 stock boundary",
            imageUrl: "https://example.com/product.png",
            salePrice: 100,
            published: true,
            variants: [],
            productType: "physical"
        };

        const vectors = [
            { stock: 0, expected: "out_of_stock" },
            { stock: 1, expected: "in_stock" },
            { stock: 10, expected: "in_stock" }
        ];

        for (const vector of vectors) {

            const feed = buildChannelFeed(
                [{
                    ...baseProduct,
                    stock: vector.stock
                }],
                "https://example.com/store"
            );

            assert.equal(feed.rows.length, 1);

            assert.equal(
                feed.rows[0].availability,
                vector.expected
            );
        }

        for (const price of [0, -1, NaN, Infinity]) {

            const feed = buildChannelFeed(
                [{
                    ...baseProduct,
                    salePrice: price
                }],
                "https://example.com/store"
            );

            assert.equal(feed.rows.length, 0);
            assert.equal(feed.skipped.length, 1);
        }

        const empty = buildChannelFeed(
            [], "https://example.com/store"
        );

        assert.equal(empty.rows.length, 0);

        assert.equal(
            empty.tsv.split("\n").length, 1
        );

        const future = buildChannelFeed(
            [{
                ...baseProduct,
                publishAt: "2099-01-01T00:00:00Z"
            }],
            "https://example.com/store"
        );

        assert.equal(future.rows.length, 0);

        assert.throws(() => {
            buildChannelFeed(
                [baseProduct],
                "http://example.com/store"
            );
        });


const {
    packageGrants,
    routeAllowed
} = await import(
    "../../checkout-service/packageFeatures.mjs"
);

const {
    planLimits,
    builtinChannels
} = await import(
    "../../checkout-service/tierLimits.mjs"
);

for (const plan of [
    "Launch",
    "Momentum",
    "Scale",
    "Apex"
]) {

    const limits = planLimits(plan);

    assert.ok(limits);

    const vectors = [
        0,
        1,
        limits.channels,
        limits.channels + 1
    ];

    for (const requested of new Set(vectors)) {

        const rows = builtinChannels.map(
            (channel, index) => ({
                plan,
                feature: "navigation.channel-" + channel,
                enabled: index < requested ? 1 : 0
            })
        );

        const grants = packageGrants(rows, plan);

        const enabled = builtinChannels.filter(
            channel =>
                grants["navigation.channel-" + channel]
        ).length;

        assert.equal(
            enabled,
            Math.min(
                requested,
                limits.channels,
                builtinChannels.length
            ),
            `${plan}: channel boundary ${requested}`
        );

        console.log(
            "QA14_X03 " + JSON.stringify({
                plan,
                requested,
                enabled,
                limit: limits.channels
            })
        );
    }

    const grants = packageGrants([], plan);

    assert.equal(
        routeAllowed(
            grants,
            "/admin/channel-requests"
        ),
        plan === "Apex",
        `${plan}: custom channel permission mismatch`
    );
}


for(const plan of ['Launch','Momentum','Scale','Apex']){
const x=await setup({plan}),getToken=async()=>{const r=await x.login('a');assert.equal(r.code,200);return r.data.token},t=await getToken();
const get=async (path,token=t)=>x.api('/admin/'+path,'GET',undefined,token);
const access=await get('package-access');assert.equal(access.code,200);
assert.equal(builtinChannels.filter(c=>access.data["navigation.channel-"+c]===true).length,planLimits(plan).channels);
assert.equal((await get('channel-requests')).code,plan==='Apex'?200:403);
console.log('plan verified',plan);
if(plan!=='Apex')continue;
for(let stock of [0,1,10]){
const product={name:"Independent green tea",price:1499.5,stock:5,category:"QA",weightKg:1,shippingCharge:0,sku:"GT-DEMO",description:"Fresh",imageUrl:"https://example.com/tea.png",published:true,promoKind:"None",promoValue:0,promoLabel:""};product.stock=stock;product.name+=' '+stock;product.sku+='-'+stock;
const r=await x.api('/admin/products','POST',product,t);assert.ok([200,201].includes(r.code),'product HTTP '+r.code+' '+r.data.message);
}
const products=(await get('products')).data;const feed=buildChannelFeed(products,'https://example.com/store');assert.equal(feed.rows.length,3);
for(let stock of [0,1,10]){const p=products.find(p=>p.sku==='GT-DEMO-'+stock);assert.equal(p.stock,stock);
assert.equal(feed.tsv.trim().split('\n').slice(1).map(r=>r.split('\t')).find(row=>row[0]===String(p.id))[5],stock?'in_stock':'out_of_stock');console.log('stock verified',stock)}
const paths=['settings','marketplace-oauth','marketplaces'];for(let p of paths)assert.equal((await get(p)).code,200,p);
assert.ok([200,204].includes((await x.api('/auth/admin/logout','POST',undefined,t)).code));
for(let p of paths)assert.ok([401,403].includes((await get(p)).code),'revocation '+p);
const exp=await getToken();assert.equal((await get('settings',exp)).code,200);
const Real=Date;const futureTime=Date.now()+365*86400000;
try{globalThis.Date=class extends Real{constructor(...a){super(...(a.length?a:[futureTime]))}static now(){return futureTime}};
for(let p of paths)assert.equal((await get(p,exp)).code,401,'expiry '+p);
}finally{globalThis.Date=Real}
}
console.log('WB '+JSON.stringify({id:'ADM-R009-X03',status:'Passed',detail:'Isolated Worker and SQLite. Channel limits 0/1/limit/+1 on four plans, default grants, persisted stock 0/1/10 in TSV, invalid prices, logout revocation and expired session with advanced clock. No external provider.'}))
}catch(e){console.log('WB '+JSON.stringify({id:'ADM-R009-X03',status:'Partial',detail:e.stack.slice(0,240)}));process.exitCode=1}