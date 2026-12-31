const architectureDescriptions = {
    metrics:['Metrics API','Supplies observed resource usage to the autoscaler.'],
    hpa:['HPA','Compares measured usage with its target and requests a new replica count through the scale interface.'],
    leader:['etcd leader','Proposes log entries to voting members. A majority must acknowledge the write.'],
    follower:['etcd peer','A voting member acknowledges replicated log entries.'],
    offline:['Offline peer','A three-member group can commit with two healthy voting members. A second loss blocks writes.'],
    plane: ['Control plane','The API, storage and decision-making loops keep the cluster converging on the requested state.'],
    a: ['Worker A','A node with space for catalog-a. Its kubelet watches assignments and reports status.'],
    b: ['Worker B','Another machine can run a second replica, reducing the effect of losing one host.'],
    c: ['Worker C','Available capacity gives the scheduler more options during recovery.'],
    api: ['API server','The shared interface for Kubernetes objects. Watches deliver updates to clients, which submit changes back here.'],
    db: ['etcd','The API server persists cluster state in this consistent key-value store. Application data needs its own storage.'],
    ctrl: ['Controllers','Control loops watch objects and request changes through the API server.'],
    sched: ['Scheduler','Filters and ranks eligible nodes and submits a binding to the API server.'],
    cli: ['kubectl','Reads catalog.yaml and submits an API request using the selected context and credentials.'],
    auth: ['Authenticate','The API server establishes the caller’s identity from credentials such as a client certificate.'],
    allow: ['Authorize','An authorizer such as RBAC checks whether this identity can perform the requested operation in this namespace.'],
    admit: ['Admission','Admission plugins can mutate or reject a write before persistence. A policy might require a resource limit.'],
    deploy: ['Deployment','The Deployment controller creates or updates a ReplicaSet through the API to match the Pod template.'],
    rs: ['ReplicaSet','The ReplicaSet controller creates Pod objects through the API when the active count falls below the target.'],
    agent: ['kubelet','The node agent reconciles assigned Pod specs and reports container and Pod status.'],
    runtime: ['Runtime','A CRI implementation like containerd manages sandboxes, images and container processes.'],
    registry: ['Registry','Distributes image layers to the runtime when a pull is needed.'],
    cni: ['CNI plugin','Configures the Pod network interface and routing and usually delegates address allocation to IPAM.'],
    pod: ['catalog-a','A Pod groups containers on one node. Its network identity can change when it is replaced.'],
    side: ['Sidecar','An optional helper can call the app on localhost because both containers share the Pod network namespace.'],
    app: ['Application +','Inspect the process and filesystem inside this container.'],
    image: ['Image layers','The image supplies the read-only files used to start the application.'],
    process: ['App process','The catalog server listens on port 8080. Its exit ends this container instance.'],
    layer: ['Writable layer','Local writes disappear when this container is replaced. Use appropriate volumes for data that must persist.'],
    dns: ['CoreDNS','Watches the Kubernetes API to answer cluster DNS questions. A regular Service name resolves to its cluster IP.'],
    slices: ['Slice controller','Publishes endpoint addresses and conditions as EndpointSlice objects through the API.'],
    proxy: ['kube-proxy','Watches Services and EndpointSlices and configures packet handling. Some CNI implementations provide an alternative.'],
    client: ['Client','A caller opens a connection to a destination address after name resolution.'],
    vip: ['Service IP','A virtual destination. Node forwarding rules translate it to a backend address.'],
    lb: ['Load balancer','Accepts incoming connections and distributes them to healthy targets.'],
    ingress: ['Ingress proxy','Matches HTTP hosts and paths and forwards to the selected backend. The proxy implements rules configured by a controller.'],
    failed: ['A offline','The node stops reporting health. Eviction timing depends on node conditions and Pod tolerations.'],
    fresh: ['New Pod','A replacement is a new object. After binding, the new node’s kubelet runs it.'],
    old: ['v1 · zone A','An existing replica can continue serving during the rollout.'],
    second: ['v1 · zone B','A second failure zone limits the effect of a single zone outage.'],
    surge: ['v2 · zone C','With spare capacity a new replica can become ready before the controller removes an old one.']
  };

// A profile describes the communication boundary, a symptom and a safe observation.
function architectureInspector(svg, advanced, inside) {
  const host=svg.closest('.console,.diagram-host');
  const panel=document.createElement('aside');
  panel.className='diagram-card';
  panel.id=svg.id+'-info';
  panel.hidden=true;
  panel.innerHTML='<button data-close>Close</button><div aria-live="polite"></div>';
  host.append(panel);
  const content=panel.lastElementChild;
  const profiles=[
    ['plane api cli','Clients and controllers · HTTPS','Timeouts can indicate an unavailable API endpoint.','Spread API replicas across zones behind a healthy load balancer.','get --raw=/readyz','Check readiness before submitting a Deployment.'],
    ['auth allow','Client → API server · HTTPS','401 indicates missing or invalid credentials. A 403 can indicate missing permissions.','Grant only the required verbs in the target namespace.','auth can-i create deployments -n <namespace>','Check whether the release identity can deploy the app.'],
    ['admit','API server → admission webhook · HTTPS','A webhook timeout can block writes.','Monitor webhook latency and choose a failure policy deliberately.','get validatingwebhookconfigurations','Check which policies could reject the image.'],
    ['metrics hpa','HPA → metrics API and scale subresource · HTTPS','Missing metrics can prevent scaling.','Set CPU requests when targeting percentage utilization.','describe hpa <name> -n <namespace>','Compare current utilization with the target.'],
    ['leader follower offline','Voting members · Raft over peer TLS','Losing the majority prevents commits.','Separate members across failure domains and keep tested backups.','get --raw=/readyz?verbose','Check API readiness for etcd errors. This does not measure quorum directly.'],
    ['db','API server → etcd · gRPC over TLS','Slow writes or a lost majority can stall persistence.','Three voting members need two votes. Monitor disk latency and test snapshot restores.','get --raw=/readyz?verbose','Look for the etcd readiness check on the API server.'],
    ['ctrl deploy rs','Controller → API server · HTTPS watches and writes','Desired replicas exceed available replicas.','Check creation events and quota before scaling.','describe deployment <name> -n <namespace>','Compare desired and available replicas after losing a Pod.'],
    ['sched','Scheduler → API server · HTTPS binding','FailedScheduling leaves a Pod Pending.','Filter by requests and constraints before scoring the remaining nodes.','describe pod <name> -n <namespace>','A Pod requesting two CPUs cannot fit on a node with one CPU available.'],
    ['a b c failed others agent','Kubelet → API server · HTTPS status and leases','A stale heartbeat can lead to an Unknown Ready condition.','Keep spare capacity for rescheduling after eviction.','describe node <name>','Inspect node conditions when one worker stops reporting.'],
    ['runtime registry image process layer app side','Kubelet → runtime · CRI gRPC over a local socket','ImagePullBackOff or repeated restarts prevent readiness.','Pin image digests and use persistent storage for durable data.','describe pod <name> -n <namespace>','Check image pull events and the last container exit reason.'],
    ['cni','Runtime → CNI plugins · local executable and JSON','Sandbox creation can fail when IP pools run out.','Monitor address usage per node.','describe pod <name> -n <namespace>','Check sandbox events before debugging application traffic.'],
    ['dns','Client → CoreDNS · UDP or TCP 53','NXDOMAIN can indicate a wrong namespace.','Run DNS replicas on separate workers.','get services -n kube-system','Resolve the app Service in its namespace before opening a connection.'],
    ['proxy vip slices','API server → node proxy · HTTPS watch','A Service can have no ready endpoints.','Inspect EndpointSlice conditions and Service selectors together.','get endpointslices -n <namespace> -o yaml','Check whether a new replica has joined the ready backends.'],
    ['client lb ingress','Client → edge proxy · HTTP or HTTPS','A 503 can indicate no healthy upstream.','Verify host and path rules and certificate renewal.','describe ingress <name> -n <namespace>','Trace a request from the public hostname to the app Service.'],
    ['cloud','Cloud controller → provider API · HTTPS','A load balancer address stays pending.','Check provider quotas and identity permissions.','describe service <name> -n <namespace>','Inspect external address allocation for the app.'],
    ['storage','Kubelet → CSI node plugin · local gRPC','FailedMount can delay startup.','Check volume topology and access modes.','get pvc -n <namespace>','Check that the claim for application data is Bound.'],
    ['pod fresh old second surge','Service → ready Pod · application TCP','Unready Pods normally receive no new Service traffic.','Budget capacity for surge Pods and monitor readiness.','get pods -n <namespace> -o wide','Compare the nodes and IPs of old and new replicas.']
  ];
  const aliases={service:'vip',pods:'pod',worker0:'a',worker1:'b',worker2:'c'};
  const simple={
    cli:'The command-line client sends your request to the cluster.',
    api:'The front desk checks requests and gives components one place to read and write state.',
    db:'The cluster’s record book stores configuration and state, separate from application data.',
    ctrl:'A supervisor compares the requested replica count with the running workload.',
    sched:'A dispatcher finds a suitable machine for a new Pod.',
    cloud:'An optional bridge connects Kubernetes to a cloud provider.',
    agent:'This worker’s local agent makes sure its assigned Pods run.',
    runtime:'The runtime starts and stops containers on the worker.',
    cni:'Network plugins connect the Pod and assign an address.',
    proxy:'The node proxy sets up rules to reach ready Service backends.',
    others:'The other workers provide space for replicas and recovery.',
    client:'A caller looks up the Service and sends a request.',
    vip:'A stable virtual address lets clients reach changing backends.',
    pod:'A Pod is the smallest scheduling unit. Each replica here serves NGINX.',
    dns:'The cluster directory translates a Service name into an address.',
    storage:'A storage driver connects the Pod to a volume.'
  };
  const engine=journey.diagram(svg,panel,(node,locked)=>{
    if(!node) return;
    const raw=node.dataset.unit,key=aliases[raw]||raw;
    const [title,definition]=architectureDescriptions[key]||[];
    const [,partners,symptom,practice,command,example]=profiles.find(([ids])=>ids.split(' ').includes(key));
    const name=advanced ? title : node.dataset.label;
    const summary=advanced ? definition : simple[key] || 'A machine that runs a share of the three NGINX replicas.';
    panel.classList.toggle('upper',node.getBoundingClientRect().top>svg.getBoundingClientRect().top+svg.getBoundingClientRect().height*.44);
    const heading=document.createElement('strong');
    heading.textContent=name;
    content.replaceChildren(heading,' '+summary);
    function add(tag,text){
      const element=document.createElement(tag);
      element.textContent=text;
      content.append(element);
      return element;
    }
    if(advanced) add('p',partners+' · '+symptom);
    if(locked || advanced){
      add('p',locked ? example : practice);
      add('code','kubectl '+command);
      if(advanced && locked) add('p',practice);
    }
    if(locked && key==='app'){
      const button=add('button','Inside catalog →');
      button.onclick=inside;
    }
  });
  return Object.assign(engine,{panel});
}
