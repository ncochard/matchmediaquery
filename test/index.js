'use strict';

var lab = exports.lab = require('@hapi/lab').script();
var code = require('@hapi/code');
var fs = require('node:fs');
var vm = require('node:vm');

var matchMedia = require('../');

function noop(){}

lab.experiment('matchMedia', function(){

  lab.test('compares a media query to a value object', function(done){
    var mql = matchMedia('(max-width: 123px)', { width: 123 });
    code.expect(mql.matches).to.equal(true);
    code.expect(mql.media).to.equal('(max-width: 123px)');
  });

  lab.test('no unit', function(done){
    var mql = matchMedia('(max-width: 123)', { width: 123 });
    code.expect(mql.matches).to.equal(true);
    code.expect(mql.media).to.equal('(max-width: 123)');
  });

  lab.test('can attempt to addListener on server', function(done){
    var mql = matchMedia('(max-width: 123px)', { width: 123 });
    mql.addListener(noop);
  });

  lab.test('can attempt to removeListener on server', function(done){
    var mql = matchMedia('(max-width: 123px)', { width: 123 });
    mql.removeListener(noop);
  });

  lab.test('can attempt to dispose on server', function(done){
    var mql = matchMedia('(max-width: 123px)', { width: 123 });
    mql.dispose();
  });

  lab.test('disposes its listeners and leaves unrelated native listeners active', function(){
    var native = new EventTarget();
    native.addListener = function(listener){
      native.addEventListener('change', listener);
    };
    native.removeListener = function(listener){
      native.removeEventListener('change', listener);
    };
    var sandbox = {
      module: { exports: {} },
      require: require,
      window: { matchMedia: function(){ return native; } }
    };
    var entry = require.resolve('../');
    vm.runInNewContext(fs.readFileSync(entry, 'utf8'), sandbox, entry);
    var mql = sandbox.module.exports('(max-width: 123px)');
    var calls = 0;
    var nativeCalls = 0;
    function onChange(){ calls++; }

    native.addListener(function(){ nativeCalls++; });
    mql.addListener(noop);
    mql.removeListener(noop);
    mql.removeListener(noop);
    mql.addListener(onChange);
    mql.addListener(onChange);
    native.dispatchEvent(new Event('change'));
    code.expect(calls).to.equal(1);

    mql.dispose();
    mql.dispose();
    native.dispatchEvent(new Event('change'));
    code.expect(calls).to.equal(1);
    code.expect(nativeCalls).to.equal(2);
  });

});
